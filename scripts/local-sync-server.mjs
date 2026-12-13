#!/usr/bin/env node
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.SYNC_PORT || 4199);
const HOST = "127.0.0.1";
const ENV_AUTO_GIT_PUSH = process.env.AUTO_GIT_PUSH === "1";

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin || "*";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sanitizeSlug(raw) {
  const clean = String(raw || "home")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || "home";
}

function sanitizeUploadRepoPath(rawRepoPath) {
  const rel = String(rawRepoPath || "").replace(/\\/g, "/").replace(/^\/+/, "");
  const m = /^public\/uploads\/(images|fonts|icons|media)\/([a-zA-Z0-9._-]+)$/.exec(rel);
  if (!m) return null;
  const folder = m[1];
  const filename = m[2];
  if (!filename || filename === "." || filename === ".." || filename.includes("..")) {
    return null;
  }
  return `public/uploads/${folder}/${filename}`;
}

async function runAutoGitPush(files, slug) {
  try {
    await execFileAsync("git", ["add", ...files], { cwd: PROJECT_ROOT });
    let hasChanges = false;
    try {
      await execFileAsync("git", ["diff", "--cached", "--quiet"], {
        cwd: PROJECT_ROOT,
      });
    } catch {
      hasChanges = true;
    }
    if (!hasChanges) {
      return { gitPushed: true, gitMessage: "Already up to date" };
    }
    await execFileAsync(
      "git",
      ["commit", "-m", `chore(editor): sync ${slug} snapshot`],
      { cwd: PROJECT_ROOT }
    );
    await execFileAsync("git", ["push"], { cwd: PROJECT_ROOT });
    return { gitPushed: true, gitMessage: `Committed & pushed ${slug}` };
  } catch (err) {
    return {
      gitPushed: false,
      gitMessage: err instanceof Error ? err.message : String(err),
    };
  }
}

const server = http.createServer((req, res) => {
  setCorsHeaders(req, res);

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method === "GET" && req.url === "/health") {
    sendJson(res, 200, {
      ok: true,
      service: "alif-local-sync-server",
      projectRoot: PROJECT_ROOT,
      autoGitPush: ENV_AUTO_GIT_PUSH,
    });
    return;
  }

  if (req.method === "POST" && req.url === "/sync") {
    let body = "";
    let aborted = false;
    req.on("data", (chunk) => {
      if (aborted) return;
      body += chunk;
      if (body.length > 32 * 1024 * 1024) {
        aborted = true;
        body = "";
        sendJson(res, 413, { ok: false, error: "Payload too large" });
      }
    });

    req.on("end", async () => {
      if (aborted || res.writableEnded) return;
      try {
        const parsed = JSON.parse(body || "{}");
        const slug = sanitizeSlug(parsed.slug);
        const doc = parsed.doc;
        const snapshot = parsed.snapshot;
        const htmlContent = typeof parsed.htmlContent === "string" ? parsed.htmlContent : "";
        const rawHtmlFile = typeof parsed.htmlFile === "string" ? parsed.htmlFile : "";
        const assets = Array.isArray(parsed.assets) ? parsed.assets : [];
        const autoGitPush = Boolean(parsed.autoGitPush) || ENV_AUTO_GIT_PUSH;

        const written = [];
        if (htmlContent && rawHtmlFile) {
          const cleanName = path.basename(rawHtmlFile.replace(/\\/g, "/"));
          if (/^[a-zA-Z0-9._-]+\.html$/.test(cleanName) && cleanName !== "index.old.html") {
            const absHtmlPath = path.join(PROJECT_ROOT, "public", cleanName);
            fs.writeFileSync(absHtmlPath, htmlContent, "utf8");
            written.push(`public/${cleanName}`);
          }
        }
        for (const asset of assets) {
          if (!asset || typeof asset !== "object") continue;
          const safeRepoPath = sanitizeUploadRepoPath(asset.repoPath);
          const rawB64 = String(asset.contentBase64 || "").replace(/^data:[^;]+;base64,/, "").trim();
          if (!safeRepoPath || !rawB64) continue;
          const absAssetPath = path.join(PROJECT_ROOT, safeRepoPath);
          fs.mkdirSync(path.dirname(absAssetPath), { recursive: true });
          fs.writeFileSync(absAssetPath, Buffer.from(rawB64, "base64"));
          written.push(safeRepoPath);
        }

        if (doc) {
          const pagePath = path.join(
            PROJECT_ROOT,
            "src",
            "data",
            "synced-pages",
            `${slug}.json`
          );
          fs.mkdirSync(path.dirname(pagePath), { recursive: true });
          fs.writeFileSync(pagePath, JSON.stringify(doc, null, 2) + "\n", "utf8");
          written.push(`src/data/synced-pages/${slug}.json`);
        }

        if (snapshot) {
          const pubPath = path.join(
            PROJECT_ROOT,
            "public",
            "data",
            "site-snapshot.json"
          );
          fs.mkdirSync(path.dirname(pubPath), { recursive: true });
          fs.writeFileSync(
            pubPath,
            JSON.stringify(snapshot, null, 2) + "\n",
            "utf8"
          );
          written.push("public/data/site-snapshot.json");

          const srcDataPath = path.join(
            PROJECT_ROOT,
            "src",
            "data",
            "siteContent.json"
          );
          fs.mkdirSync(path.dirname(srcDataPath), { recursive: true });
          fs.writeFileSync(
            srcDataPath,
            JSON.stringify(snapshot, null, 2) + "\n",
            "utf8"
          );
          written.push("src/data/siteContent.json");
        }

        let gitResult = { gitPushed: false, gitMessage: "Auto Git Push disabled" };
        if (autoGitPush && written.length > 0) {
          gitResult = await runAutoGitPush(written, slug);
        }

        sendJson(res, 200, {
          ok: true,
          slug,
          filesWritten: written,
          ...gitResult,
        });
      } catch (err) {
        sendJson(res, 400, {
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    });
    return;
  }

  sendJson(res, 404, { ok: false, error: "Not found" });
});

server.listen(PORT, HOST, () => {
  console.log(
    `[local-sync-server] Listening on http://${HOST}:${PORT} (root: ${PROJECT_ROOT})`
  );
});
