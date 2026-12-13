// Shared GitHub Contents API + Supabase Auth helpers for Vercel Serverless Functions
const https = require("node:https");

const DEFAULT_OWNER = "shamil-ai";
const DEFAULT_REPO = "alif-manhaj-fest";
const DEFAULT_BRANCH = "main";
const DEFAULT_SUPABASE_URL = "https://xlqysqfwixlgfsoedukt.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhscXlzcWZ3aXhsZ2Zzb2VkdWt0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMTg3OTcsImV4cCI6MjExMTY5NDc5N30.hrSsOJir_J_c4XzQMLPj2jrHlECXTq3Ea7KA5FaYBAk";

function sanitizeEnvValue(raw) {
  return String(raw || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/[\r\n]+/g, "");
}

function resolveRepoConfig() {
  let owner = sanitizeEnvValue(process.env.GITHUB_OWNER) || DEFAULT_OWNER;
  let repo = sanitizeEnvValue(process.env.GITHUB_REPO) || DEFAULT_REPO;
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
  const branch = sanitizeEnvValue(process.env.GITHUB_BRANCH) || DEFAULT_BRANCH;
  const token = sanitizeEnvValue(process.env.GITHUB_TOKEN || process.env.GH_TOKEN);
  return { owner, repo, branch, token };
}

function setNoStoreHeaders(res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("CDN-Cache-Control", "no-store");
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
}

function formatErrorMessage(err, fallback = "Unknown server error") {
  if (!err || typeof err !== "object") return String(err || fallback);
  const base = err.message || fallback;
  const causeMsg =
    err.cause && typeof err.cause === "object"
      ? err.cause.message || err.cause.code || ""
      : "";
  return causeMsg && !base.includes(causeMsg) ? `${base} (${causeMsg})` : base;
}

function httpsRequestJson(urlStr, { method = "GET", headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const req = https.request(
      {
        hostname: u.hostname,
        port: u.port || 443,
        path: `${u.pathname}${u.search}`,
        method,
        headers,
      },
      (resp) => {
        const chunks = [];
        resp.on("data", (chunk) => chunks.push(chunk));
        resp.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let json = {};
          try {
            json = text ? JSON.parse(text) : {};
          } catch {
            json = {};
          }
          const status = resp.statusCode || 500;
          resolve({ status, ok: status >= 200 && status < 300, json });
        });
      }
    );
    req.on("error", reject);
    if (body !== undefined) {
      req.write(body);
    }
    req.end();
  });
}

async function resilientFetchJson(url, options = {}) {
  const { method = "GET", headers = {}, body } = options;
  if (typeof fetch === "function") {
    try {
      const resp = await fetch(url, {
        method,
        headers,
        ...(body !== undefined ? { body } : {}),
      });
      const json = await resp.json().catch(() => ({}));
      return { status: resp.status, ok: resp.ok, json };
    } catch {
      // Fallback to native node:https if undici fetch throws "fetch failed"
    }
  }
  return httpsRequestJson(url, { method, headers, body });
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
  const supabaseUrl =
    sanitizeEnvValue(process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL) ||
    DEFAULT_SUPABASE_URL;
  const supabaseKey =
    sanitizeEnvValue(
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
    ) || DEFAULT_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return false;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;

  const base = supabaseUrl.replace(/\/+$/, "");
  const headers = { Authorization: authHeader, apikey: supabaseKey };

  const userRes = await resilientFetchJson(`${base}/auth/v1/user`, { headers });
  if (!userRes.ok) return false;
  const user = userRes.json;
  if (!user || !user.id) return false;

  const profRes = await resilientFetchJson(
    `${base}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role_key,is_active&limit=1`,
    { headers }
  );
  if (!profRes.ok) return false;
  const rows = profRes.json;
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

function buildGitHubHeaders(token, hasBody = false) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "alif-fest-editor",
  };
  if (hasBody) {
    headers["Content-Type"] = "application/json";
  }
  const cleanToken = sanitizeEnvValue(token);
  if (cleanToken) {
    headers.Authorization = `Bearer ${cleanToken}`;
  }
  return headers;
}

async function fetchGitHubFile({ owner, repo, branch, token, filePath }) {
  const encodedPath = encodeGitHubContentsPath(filePath);
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`;
  const resp = await resilientFetchJson(url, {
    method: "GET",
    headers: buildGitHubHeaders(token, false),
  });
  return { resp, json: resp.json, url };
}

async function putGitHubFileWithRetry({
  owner,
  repo,
  branch,
  token,
  filePath,
  contentBase64,
  message,
  maxRetries = 3,
}) {
  const encodedPath = encodeGitHubContentsPath(filePath);
  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;
  const ghHeaders = buildGitHubHeaders(token, true);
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

    const putResp = await resilientFetchJson(apiUrl, {
      method: "PUT",
      headers: ghHeaders,
      body: JSON.stringify({
        message,
        content: cleanB64,
        branch,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });

    const putJson = putResp.json || {};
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
  formatErrorMessage,
  resilientFetchJson,
  parseJsonBody,
  verifySupabaseUser,
  validateSyncPath,
  encodeGitHubContentsPath,
  buildGitHubHeaders,
  fetchGitHubFile,
  putGitHubFileWithRetry,
};
