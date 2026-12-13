// Vercel Serverless Function: commits uploaded editor assets directly to GitHub (public/assets/editor or public/uploads/*)
const {
  resolveRepoConfig,
  setNoStoreHeaders,
  formatErrorMessage,
  parseJsonBody,
  verifySupabaseUser,
  validateSyncPath,
  putGitHubFileWithRetry,
} = require("./_github-common");

const DEFAULT_UPLOAD_DIR = "public/assets/editor";
const ALLOWED_EXTS = new Set([
  "webp",
  "png",
  "jpg",
  "jpeg",
  "avif",
  "svg",
  "gif",
  "woff2",
  "woff",
  "ttf",
  "otf",
]);

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  setNoStoreHeaders(res);

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { owner, repo, branch, token } = resolveRepoConfig();
  if (!token) {
    return res.status(503).json({
      error: "GITHUB_TOKEN_NOT_SET",
      message: "Add GITHUB_TOKEN in Vercel Environment Variables to enable GitHub asset storage.",
    });
  }

  try {
    const authorized = await verifySupabaseUser(req.headers.authorization);
    if (!authorized) {
      return res.status(401).json({ error: "Unauthorized: valid Supabase session required." });
    }

    const body = await parseJsonBody(req);
    const rawFilename = String(body.filename || "").trim();
    const requestedRepoPath = String(body.repoPath || "").trim();
    const contentBase64 = String(body.contentBase64 || "")
      .replace(/^data:[^;]+;base64,/, "")
      .trim();

    if ((!rawFilename && !requestedRepoPath) || !contentBase64) {
      return res.status(400).json({ error: "Missing filename/repoPath or contentBase64." });
    }

    let repoFilePath = "";
    let cleanName = "";

    if (requestedRepoPath) {
      const check = validateSyncPath(requestedRepoPath);
      if (
        !check.ok ||
        (!check.path.startsWith("public/assets/") && !check.path.startsWith("public/uploads/"))
      ) {
        return res.status(400).json({
          error: "INVALID_PATH",
          message: "repoPath must reside inside public/assets/ or public/uploads/.",
        });
      }
      repoFilePath = check.path;
      cleanName = repoFilePath.split("/").pop() || "asset";
    } else {
      cleanName = rawFilename
        .replace(/^\/+/, "")
        .replace(/[^a-zA-Z0-9._-]+/g, "-")
        .replace(/^-+|-+$/g, "");
      const uploadDir = (process.env.GITHUB_UPLOAD_DIR || DEFAULT_UPLOAD_DIR).replace(
        /^\/+|\/+$/g,
        ""
      );
      repoFilePath = `${uploadDir}/${cleanName}`;
      const check = validateSyncPath(repoFilePath);
      if (!check.ok) {
        return res.status(400).json({ error: "INVALID_PATH", message: check.error });
      }
      repoFilePath = check.path;
    }

    const ext = cleanName.includes(".") ? cleanName.split(".").pop().toLowerCase() : "";
    if (!ALLOWED_EXTS.has(ext)) {
      return res.status(400).json({ error: `Unsupported file extension: .${ext}` });
    }

    const committed = await putGitHubFileWithRetry({
      owner,
      repo,
      branch,
      token,
      filePath: repoFilePath,
      contentBase64,
      message: String(body.message || `chore(assets): upload ${cleanName} via site editor`),
      maxRetries: 2,
    });

    const localPath = repoFilePath.startsWith("public/")
      ? "/" + repoFilePath.slice("public/".length)
      : "/" + repoFilePath;
    const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${repoFilePath}`;

    return res.status(200).json({
      ok: true,
      owner,
      repo,
      branch,
      sha: committed.sha,
      commitSha: committed.commitSha,
      githubPath: repoFilePath,
      localPath,
      rawUrl,
    });
  } catch (err) {
    const status = typeof err?.status === "number" && err.status >= 400 ? err.status : 500;
    return res.status(status).json({
      error: "UPLOAD_FAILED",
      message: formatErrorMessage(err, "Unknown server error"),
    });
  }
};
