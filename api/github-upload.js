// Vercel Serverless Function: commits uploaded editor images directly to GitHub (public/assets/editor)
const DEFAULT_OWNER = "shamil-ai";
const DEFAULT_REPO = "alif-fest";
const DEFAULT_BRANCH = "main";
const DEFAULT_UPLOAD_DIR = "public/assets/editor";
const ALLOWED_EXTS = new Set(["webp", "png", "jpg", "jpeg", "avif", "svg", "gif"]);

async function parseJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body);
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

async function verifySupabaseUser(authHeader) {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return false;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;

  const base = supabaseUrl.replace(/\/+$/, "");
  const headers = { Authorization: authHeader, apikey: supabaseKey };
  const resp = await fetch(`${base}/auth/v1/user`, { headers });
  if (!resp.ok) return false;
  const user = await resp.json().catch(() => null);
  if (!user || !user.id) return false;

  const profResp = await fetch(
    `${base}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role_key,is_active&limit=1`,
    { headers }
  );
  if (!profResp.ok) return false;
  const rows = await profResp.json().catch(() => []);
  const prof = Array.isArray(rows) ? rows[0] : null;
  if (!prof || prof.is_active === false) return false;
  return prof.role_key === "super_admin" || prof.role_key === "festival_admin";
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const token = process.env.GITHUB_TOKEN;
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
    const contentBase64 = String(body.contentBase64 || "").replace(/^data:[^;]+;base64,/, "").trim();

    if (!rawFilename || !contentBase64) {
      return res.status(400).json({ error: "Missing filename or contentBase64." });
    }

    const cleanName = rawFilename
      .replace(/^\/+/, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const ext = cleanName.includes(".") ? cleanName.split(".").pop().toLowerCase() : "";
    if (!ALLOWED_EXTS.has(ext)) {
      return res.status(400).json({ error: `Unsupported file extension: .${ext}` });
    }

    const owner = process.env.GITHUB_OWNER || DEFAULT_OWNER;
    const repo = process.env.GITHUB_REPO || DEFAULT_REPO;
    const branch = process.env.GITHUB_BRANCH || DEFAULT_BRANCH;
    const uploadDir = (process.env.GITHUB_UPLOAD_DIR || DEFAULT_UPLOAD_DIR).replace(/^\/+|\/+$/g, "");
    const repoFilePath = `${uploadDir}/${cleanName}`;

    const ghApiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${repoFilePath}`;
    const ghHeaders = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "alif-fest-site-editor",
    };
    let existingSha;
    const checkResp = await fetch(`${ghApiUrl}?ref=${encodeURIComponent(branch)}`, {
      method: "GET",
      headers: ghHeaders,
    });
    if (checkResp.ok) {
      const checkJson = await checkResp.json().catch(() => ({}));
      if (checkJson && typeof checkJson.sha === "string") {
        existingSha = checkJson.sha;
      }
    }
    const ghResp = await fetch(ghApiUrl, {
      method: "PUT",
      headers: ghHeaders,
      body: JSON.stringify({
        message: `chore(assets): upload ${cleanName} via site editor`,
        content: contentBase64,
        branch,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });

    const ghJson = await ghResp.json().catch(() => ({}));
    if (!ghResp.ok) {
      return res.status(ghResp.status).json({
        error: "GITHUB_API_ERROR",
        message: ghJson.message || "GitHub upload failed",
      });
    }

    const localPath = repoFilePath.startsWith("public/")
      ? "/" + repoFilePath.slice("public/".length)
      : "/" + repoFilePath;
    const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${repoFilePath}`;

    return res.status(200).json({
      ok: true,
      githubPath: repoFilePath,
      localPath,
      rawUrl,
    });
  } catch (err) {
    return res.status(500).json({
      error: "UPLOAD_FAILED",
      message: err instanceof Error ? err.message : "Unknown server error",
    });
  }
};
