// Shared GitHub Contents API + Supabase Auth helpers for Vercel Serverless Functions
const DEFAULT_OWNER = "shamil-ai";
const DEFAULT_REPO = "alif-manhaj-fest";
const DEFAULT_BRANCH = "main";

function resolveRepoConfig() {
  let owner = (process.env.GITHUB_OWNER || DEFAULT_OWNER).trim();
  let repo = (process.env.GITHUB_REPO || DEFAULT_REPO).trim();
  if (repo.includes("/")) {
    const parts = repo
      .split("/")
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length === 2) {
      owner = parts[0];
      repo = parts[1];
    }
  }
  const branch = (process.env.GITHUB_BRANCH || DEFAULT_BRANCH).trim() || DEFAULT_BRANCH;
  const token = (process.env.GITHUB_TOKEN || "").trim();
  return { owner, repo, branch, token };
}

function setNoStoreHeaders(res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("CDN-Cache-Control", "no-store");
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return req.body ? JSON.parse(req.body) : {};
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

function validateSyncPath(rawPath) {
  const normalized = String(rawPath || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "");

  if (!normalized || normalized.includes("\0")) {
    return { ok: false, error: "Invalid empty or malformed path." };
  }

  const segments = normalized.split("/");
  if (
    segments.some(
      (seg) =>
        !seg ||
        seg === "." ||
        seg === ".." ||
        seg.toLowerCase().startsWith(".env") ||
        seg === ".git" ||
        seg === "node_modules"
    )
  ) {
    return { ok: false, error: "Path contains forbidden segments." };
  }

  if (!/^[a-zA-Z0-9._/-]+$/.test(normalized)) {
    return { ok: false, error: "Path contains unsupported characters." };
  }

  const isPublicFile = normalized.startsWith("public/") && segments.length >= 2;
  const isSyncedPageJson = /^src\/data\/synced-pages\/[a-zA-Z0-9._-]+\.json$/.test(normalized);
  const isSiteContentJson = normalized === "src/data/siteContent.json";

  if (!isPublicFile && !isSyncedPageJson && !isSiteContentJson) {
    return {
      ok: false,
      error: "Unauthorized path: only public/* and editor data files are allowed.",
    };
  }

  return { ok: true, path: normalized };
}

function encodeGitHubContentsPath(filePath) {
  return filePath
    .split("/")
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

function buildGitHubHeaders(token) {
  const headers = {
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
    "User-Agent": "alif-fest-site-editor",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchGitHubFile({ owner, repo, branch, token, filePath }) {
  const encodedPath = encodeGitHubContentsPath(filePath);
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`;
  const resp = await fetch(url, {
    method: "GET",
    headers: buildGitHubHeaders(token),
    cache: "no-store",
  });
  const json = await resp.json().catch(() => ({}));
  return { resp, json, url };
}

async function putGitHubFileWithRetry({
  owner,
  repo,
  branch,
  token,
  filePath,
  contentBase64,
  message,
  maxRetries = 2,
}) {
  const encodedPath = encodeGitHubContentsPath(filePath);
  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;
  const ghHeaders = buildGitHubHeaders(token);
  const cleanB64 = String(contentBase64 || "")
    .replace(/^data:[^;]+;base64,/, "")
    .replace(/\s+/g, "");

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    let existingSha;
    const { resp: checkResp, json: checkJson } = await fetchGitHubFile({
      owner,
      repo,
      branch,
      token,
      filePath,
    });

    if (checkResp.ok && checkJson && typeof checkJson.sha === "string") {
      existingSha = checkJson.sha;
    } else if (!checkResp.ok && checkResp.status !== 404) {
      const err = new Error(checkJson.message || `GitHub SHA check failed (${checkResp.status})`);
      err.status = checkResp.status;
      throw err;
    }

    const putResp = await fetch(apiUrl, {
      method: "PUT",
      headers: ghHeaders,
      cache: "no-store",
      body: JSON.stringify({
        message,
        content: cleanB64,
        branch,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });

    const putJson = await putResp.json().catch(() => ({}));
    if (putResp.ok) {
      return {
        path: filePath,
        sha: putJson?.content?.sha || null,
        commitSha: putJson?.commit?.sha || null,
        htmlUrl: putJson?.content?.html_url || null,
      };
    }

    if (putResp.status === 409 && attempt < maxRetries) {
      await new Promise((resolve) => setTimeout(resolve, 120 * (attempt + 1)));
      continue;
    }

    const err = new Error(putJson.message || `GitHub commit failed (${putResp.status})`);
    err.status = putResp.status;
    throw err;
  }

  const err = new Error("GitHub commit failed after 409 retries.");
  err.status = 409;
  throw err;
}

module.exports = {
  resolveRepoConfig,
  setNoStoreHeaders,
  parseJsonBody,
  verifySupabaseUser,
  validateSyncPath,
  encodeGitHubContentsPath,
  buildGitHubHeaders,
  fetchGitHubFile,
  putGitHubFileWithRetry,
};
