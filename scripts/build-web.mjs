import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const distDir = path.join(rootDir, "dist");
const expoCli = path.join(rootDir, "node_modules", "expo", "bin", "cli");

// Step A: Export the Expo Router web app into dist/
console.log("[build-web] Step A: Exporting Expo Router web app to dist/...");
execFileSync(
  process.execPath,
  [expoCli, "export", "--platform", "web", "--output-dir", "dist", "--clear"],
  {
    cwd: rootDir,
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_ENV: "production",
    },
  }
);

const exportedEntryHtml = path.join(distDir, "index.html");
if (!fs.existsSync(exportedEntryHtml)) {
  throw new Error("[build-web] Expo export did not generate dist/index.html");
}

const expoEntryRaw = fs.readFileSync(exportedEntryHtml, "utf8");

// Extract Expo's generated CSS and JS bundle tags (or discover from dist/_expo/static/)
const cssLinks = [];
const cssDir = path.join(distDir, "_expo", "static", "css");
if (fs.existsSync(cssDir)) {
  for (const name of fs.readdirSync(cssDir)) {
    if (name.endsWith(".css")) {
      cssLinks.push(`/_expo/static/css/${name}`);
    }
  }
}

const jsEntries = [];
const jsWebDir = path.join(distDir, "_expo", "static", "js", "web");
if (fs.existsSync(jsWebDir)) {
  for (const name of fs.readdirSync(jsWebDir)) {
    if (/^entry-.*\.js$/.test(name)) {
      jsEntries.push(`/_expo/static/js/web/${name}`);
    }
  }
}

if (jsEntries.length === 0) {
  const scriptMatches = [...expoEntryRaw.matchAll(/src="(\/_expo\/static\/js\/[^"]+\.js)"/g)];
  for (const m of scriptMatches) jsEntries.push(m[1]);
}

if (jsEntries.length === 0) {
  throw new Error("[build-web] Could not locate Expo entry JS bundle in dist/_expo/static/js/");
}

// Step B: Create clean, dedicated dist/editor-app.html BEFORE copying public/* into dist/
// Note: Expo uses public/index.html as an HTML template if present, so we explicitly build
// a clean SPA shell with <div id="root"></div> and zero landing-page DOM.
const editorAppHtmlPath = path.join(distDir, "editor-app.html");
const cssTags = cssLinks
  .map(
    (href) =>
      `    <link rel="preload" href="${href}" as="style" />\n    <link rel="stylesheet" href="${href}" />`
  )
  .join("\n");
const scriptTags = jsEntries
  .map(
    (src) =>
      `    <script src="${src}" defer onerror="window.__showEditorFatalError && window.__showEditorFatalError('Failed to load bundle: ${src}')"></script>`
  )
  .join("\n");

const cleanExpoShellHtml = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
    />
    <title>Alif 2K26 — Visual Site Editor &amp; Admin</title>
    <link rel="icon" type="image/png" sizes="48x48" href="/assets/brand/favicon.png" />
    <link rel="shortcut icon" href="/favicon.ico" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Naskh+Arabic:wght@400;600;700&family=Noto+Sans+Malayalam:wght@400;500;600;700&family=Outfit:wght@400;500;600;700;800;900&family=Poppins:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
${cssTags}
    <style>
      html,
      body,
      #root {
        height: 100%;
        min-height: 100dvh;
        width: 100%;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        flex: 1;
        background-color: #090d16;
        color: #ffffff;
      }
      #root > div {
        flex: 1;
        min-height: 100dvh;
      }
      @keyframes ed-spin {
        to {
          transform: rotate(360deg);
        }
      }
    </style>
    <script>
      window.global = window.global || window;
      window.process = window.process || { env: {} };
    </script>
  </head>
  <body>
    <div id="root"></div>
    <div
      id="editor-fallback-error"
      style="display:none;position:fixed;inset:0;z-index:99999;background:#090d16;color:#ffffff;font-family:Outfit,Inter,system-ui,sans-serif;align-items:center;justify-content:center;padding:24px;"
    >
      <div style="max-width:560px;width:100%;background:#111827;border:1px solid #334155;border-radius:16px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.65);">
        <div style="font-size:12px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#94a3b8;margin-bottom:8px;">
          Visual Editor Runtime Error
        </div>
        <h2 style="margin:0 0 10px 0;font-size:20px;font-weight:800;color:#ffffff;">
          Unable to start the Visual Site Editor
        </h2>
        <pre
          id="editor-fallback-error-msg"
          style="margin:0 0 16px 0;padding:12px;border-radius:10px;background:#090d16;border:1px solid #1e293b;color:#e2e8f0;font-size:12px;line-height:1.5;white-space:pre-wrap;word-break:break-word;max-height:220px;overflow:auto;"
        ></pre>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button
            type="button"
            onclick="window.location.reload()"
            style="padding:10px 16px;border-radius:10px;border:0;background:#ffffff;color:#090d16;font-size:13px;font-weight:800;cursor:pointer;"
          >
            Reload Editor
          </button>
          <a
            href="/index.html"
            style="padding:10px 16px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;"
          >
            Back to Home
          </a>
        </div>
      </div>
    </div>
    <script>
      (function () {
        function showFatalEditorError(err) {
          var box = document.getElementById("editor-fallback-error");
          var msgEl = document.getElementById("editor-fallback-error-msg");
          if (!box || !msgEl) return;
          var text = "";
          if (err && typeof err === "object") {
            text = (err.message || String(err)) + (err.stack ? "\\n\\n" + err.stack : "");
          } else {
            text = String(err || "Unknown runtime error");
          }
          msgEl.textContent = text;
          box.style.display = "flex";
        }
        window.__showEditorFatalError = showFatalEditorError;
        window.addEventListener("error", function (event) {
          var root = document.getElementById("root");
          if (!root || !root.hasChildNodes()) {
            showFatalEditorError(event.error || event.message || "Script execution error");
          }
        });
        window.addEventListener("unhandledrejection", function (event) {
          var root = document.getElementById("root");
          if (!root || !root.hasChildNodes()) {
            showFatalEditorError(event.reason || "Unhandled promise rejection");
          }
        });
        window.addEventListener("load", function () {
          setTimeout(function () {
            var root = document.getElementById("root");
            if (root && !root.hasChildNodes()) {
              showFatalEditorError(
                "App bundle did not mount into #root. Check browser console for module or network errors."
              );
            }
          }, 4000);
        });
      })();
    </script>
${scriptTags}
  </body>
</html>
`;

fs.writeFileSync(editorAppHtmlPath, cleanExpoShellHtml, "utf8");
console.log("[build-web] Step B: Built clean Expo SPA shell at dist/editor-app.html");

const legacyExpoShell = path.join(distDir, "_expo_app.html");
if (fs.existsSync(legacyExpoShell)) {
  fs.unlinkSync(legacyExpoShell);
}

// Step C: Copy static public/ site (including public/index.html) into dist/
fs.cpSync(publicDir, distDir, { recursive: true, force: true });
console.log("[build-web] Step C: Copied static public/ files into dist/");

// Verify outputs
const finalIndexHtml = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
const finalEditorHtml = fs.readFileSync(editorAppHtmlPath, "utf8");

if (!finalIndexHtml.includes("Alif 2k26 — Manhaj Art Fiesta") || !finalIndexHtml.includes("scene-backdrop")) {
  throw new Error("[build-web] dist/index.html is not the static Alif 2k26 homepage!");
}
if (!finalEditorHtml.includes('<div id="root"></div>') || !finalEditorHtml.includes("/_expo/static/js/")) {
  throw new Error("[build-web] dist/editor-app.html is missing #root or _expo/static/js bundle!");
}
if (finalEditorHtml.includes("Alif 2k26 — Manhaj Art Fiesta") || finalEditorHtml.includes("scene-backdrop")) {
  throw new Error("[build-web] dist/editor-app.html unexpectedly contains landing-page HTML!");
}
if (finalIndexHtml === finalEditorHtml) {
  throw new Error("[build-web] dist/index.html and dist/editor-app.html must be different!");
}

// Verify every local <script src> and <link href> in dist/editor-app.html uses a root-relative path and exists in dist/
const assetRefMatches = [
  ...finalEditorHtml.matchAll(/<(?:script|link)\b[^>]+(?:src|href)="([^"]+)"/g),
];
for (const m of assetRefMatches) {
  const ref = m[1];
  if (/^https?:\/\//i.test(ref)) continue;
  if (!ref.startsWith("/")) {
    throw new Error(`[build-web] dist/editor-app.html asset reference must be root-relative: ${ref}`);
  }
  // Ignore optional favicon.ico if brand png exists, otherwise enforce file existence
  const resolved = path.join(distDir, ref.slice(1));
  if (!fs.existsSync(resolved) && ref !== "/favicon.ico") {
    throw new Error(`[build-web] Referenced asset in dist/editor-app.html does not exist: dist${ref}`);
  }
}

// Verify every entry JS bundle parses cleanly as a classic deferred script (catches bare import.meta)
for (const src of jsEntries) {
  const bundlePath = path.join(distDir, src.replace(/^\//, ""));
  const code = fs.readFileSync(bundlePath, "utf8");
  try {
    new vm.Script(code, { filename: src });
  } catch (err) {
    throw new Error(
      `[build-web] Bundle syntax check failed for ${src} (cannot run as classic <script defer>): ${
        err instanceof Error ? err.message : String(err)
      }`
    );
  }
}

const requiredFiles = [
  "index.html",
  "editor-app.html",
  "results.html",
  "programs.html",
  "leaderboard.html",
  "downloads.html",
  "team.html",
];

for (const rel of requiredFiles) {
  const target = path.join(distDir, rel);
  if (!fs.existsSync(target)) {
    throw new Error(`[build-web] Missing required output file: dist/${rel}`);
  }
}

console.log("[build-web] Verified dist/index.html (static homepage) and dist/editor-app.html (Expo/Editor SPA) successfully.");
