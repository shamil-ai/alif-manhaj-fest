import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
  .map((src) => `    <script src="${src}" defer></script>`)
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
        width: 100%;
        margin: 0;
        padding: 0;
        display: flex;
        flex: 1;
        background-color: #000000;
        color: #ffffff;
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
