// Vercel Serverless Function: Two-way GitHub Sync (GET pull/list & POST auto-commit with 409 retry)
const {
  resolveRepoConfig,
  setNoStoreHeaders,
  formatErrorMessage,
  resilientFetchJson,
  parseJsonBody,
  verifySupabaseUser,
  validateSyncPath,
  fetchGitHubFile,
  putGitHubFileWithRetry,
  buildGitHubHeaders,
} = require("./_github-common");

const PREFERRED_PAGE_ORDER = [
  "index.html",
  "results.html",
  "programs.html",
  "leaderboard.html",
  "schedule.html",
  "downloads.html",
  "gallery.html",
  "candidate-search.html",
  "team.html",
  "judge.html",
  "candidate.html",
  "admin.html",
  "login.html",
];

function sortPublicPages(a, b) {
  const ai = PREFERRED_PAGE_ORDER.indexOf(a.name);
  const bi = PREFERRED_PAGE_ORDER.indexOf(b.name);
  if (ai !== -1 && bi !== -1) return ai - bi;
  if (ai !== -1) return -1;
  if (bi !== -1) return 1;
  return a.name.localeCompare(b.name);
}

function getQueryParam(req, key) {
  if (req.query && typeof req.query[key] === "string") {
    return req.query[key];
  }
  try {
    const url = new URL(req.url || "/", "http://localhost");
    return url.searchParams.get(key) || "";
  } catch {
    return "";
  }
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  setNoStoreHeaders(res);

  if (req.method === "OPTIONS") return res.status(200).end();

  const { owner, repo, branch, token } = resolveRepoConfig();

  try {
    const authorized = await verifySupabaseUser(req.headers.authorization);
    if (!authorized) {
      return res.status(401).json({
        ok: false,
        error: "UNAUTHORIZED",
        message: "Valid Super Admin or Festival Admin Supabase session required.",
      });
    }

    if (req.method === "GET") {
      const requestedPath = getQueryParam(req, "path").trim();

      if (!requestedPath) {
        const listUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/public?ref=${encodeURIComponent(branch)}`;
        const ghResp = await resilientFetchJson(listUrl, {
          method: "GET",
          headers: buildGitHubHeaders(token, false),
        });
        const ghJson = ghResp.json;
        if (!ghResp.ok) {
          const statusOut = !token ? 500 : ghResp.status;
          return res.status(statusOut).json({
            ok: false,
            error: !token
              ? "Missing GITHUB_TOKEN in Vercel env"
              : "GITHUB_API_ERROR",
            message: !token
              ? "Missing GITHUB_TOKEN in Vercel env. Add GITHUB_TOKEN in Vercel Environment Variables."
              : ghJson?.message || `Failed to list public/*.html from GitHub (${ghResp.status})`,
            tokenConfigured: Boolean(token),
          });
        }

        const pages = (Array.isArray(ghJson) ? ghJson : [])
          .filter(
            (item) =>
              item &&
              item.type === "file" &&
              typeof item.name === "string" &&
              item.name.toLowerCase().endsWith(".html") &&
              item.name !== "index.old.html"
          )
          .map((item) => ({
            name: item.name,
            slug: item.name === "index.html" ? "home" : item.name.replace(/\.html$/i, ""),
            path: item.path,
            sha: item.sha,
            size: item.size,
            htmlUrl: item.html_url || null,
          }))
          .sort(sortPublicPages);

        return res.status(200).json({
          ok: true,
          owner,
          repo,
          branch,
          tokenConfigured: Boolean(token),
          pages,
        });
      }

      const pathCheck = validateSyncPath(requestedPath);
      if (!pathCheck.ok) {
        return res.status(400).json({
          ok: false,
          error: "INVALID_PATH",
          message: pathCheck.error,
        });
      }

      const { resp: ghResp, json: ghJson } = await fetchGitHubFile({
        owner,
        repo,
        branch,
        token,
        filePath: pathCheck.path,
      });

      if (!ghResp.ok) {
        const statusOut = !token && (ghResp.status === 401 || ghResp.status === 403 || ghResp.status === 404)
          ? 500
          : ghResp.status;
        return res.status(statusOut).json({
          ok: false,
          error: !token && (ghResp.status === 401 || ghResp.status === 403 || ghResp.status === 404)
            ? "Missing GITHUB_TOKEN in Vercel env"
            : ghResp.status === 404
            ? "NOT_FOUND"
            : "GITHUB_API_ERROR",
          message: !token && (ghResp.status === 401 || ghResp.status === 403 || ghResp.status === 404)
            ? "Missing GITHUB_TOKEN in Vercel env. Add GITHUB_TOKEN in Vercel Environment Variables."
            : ghJson?.message || `Failed to fetch ${pathCheck.path} (${ghResp.status})`,
          path: pathCheck.path,
          tokenConfigured: Boolean(token),
        });
      }

      const cleanB64 = String(ghJson.content || "").replace(/\s+/g, "");
      const decodedText = cleanB64 ? Buffer.from(cleanB64, "base64").toString("utf8") : "";

      return res.status(200).json({
        ok: true,
        owner,
        repo,
        branch,
        tokenConfigured: Boolean(token),
        path: ghJson.path || pathCheck.path,
        sha: ghJson.sha || null,
        size: ghJson.size ?? decodedText.length,
        content: decodedText,
        encoding: "utf-8",
      });
    }

    if (req.method === "POST") {
      if (!token) {
        return res.status(500).json({
          ok: false,
          error: "Missing GITHUB_TOKEN in Vercel env",
          message: "Missing GITHUB_TOKEN in Vercel env. Add GITHUB_TOKEN in Vercel Environment Variables to enable automatic GitHub sync.",
        });
      }

      const body = await parseJsonBody(req);
      const batch = Array.isArray(body.files)
        ? body.files
        : body.path
          ? [
              {
                path: body.path,
                content: body.content,
                contentBase64: body.contentBase64,
                message: body.message,
              },
            ]
          : [];

      if (batch.length === 0) {
        return res.status(400).json({
          ok: false,
          error: "MISSING_FILES",
          message: "Provide path + content/contentBase64 or files array.",
        });
      }

      const validatedEntries = [];
      for (const entry of batch) {
        const check = validateSyncPath(entry?.path);
        if (!check.ok) {
          return res.status(400).json({
            ok: false,
            error: "INVALID_PATH",
            message: `${entry?.path || ""}: ${check.error}`,
          });
        }
        let b64 = "";
        if (typeof entry.contentBase64 === "string" && entry.contentBase64.trim()) {
          b64 = entry.contentBase64.replace(/^data:[^;]+;base64,/, "").trim();
        } else if (typeof entry.content === "string") {
          b64 = Buffer.from(entry.content, "utf8").toString("base64");
        } else {
          return res.status(400).json({
            ok: false,
            error: "MISSING_CONTENT",
            message: `Missing content or contentBase64 for ${check.path}.`,
          });
        }
        validatedEntries.push({
          path: check.path,
          contentBase64: b64,
          message: String(
            entry.message || body.message || `chore(editor): sync ${check.path} via visual editor`
          ).trim(),
        });
      }

      const results = [];
      for (const item of validatedEntries) {
        const committed = await putGitHubFileWithRetry({
          owner,
          repo,
          branch,
          token,
          filePath: item.path,
          contentBase64: item.contentBase64,
          message: item.message,
          maxRetries: 2,
        });
        results.push(committed);
      }

      return res.status(200).json({
        ok: true,
        owner,
        repo,
        branch,
        committed: results,
        ...(results.length === 1 ? results[0] : {}),
      });
    }

    return res.status(405).json({ ok: false, error: "Method not allowed" });
  } catch (err) {
    const status = typeof err?.status === "number" && err.status >= 400 ? err.status : 500;
    return res.status(status).json({
      ok: false,
      error: "GITHUB_SYNC_FAILED",
      message: formatErrorMessage(err, "Unknown GitHub sync error"),
    });
  }
};
