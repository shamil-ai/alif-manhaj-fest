import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const distDir = path.join(rootDir, "dist");
const expoCli = path.join(rootDir, "node_modules", "expo", "bin", "cli");

console.log("[build-web] Exporting Expo Router web app to dist/...");
execFileSync(process.execPath, [expoCli, "export", "--platform", "web", "--clear"], {
  cwd: rootDir,
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: "production",
  },
});

const exportedEntryHtml = path.join(distDir, "index.html");
const expoAppHtml = path.join(distDir, "_expo_app.html");

if (!fs.existsSync(exportedEntryHtml)) {
  throw new Error("[build-web] Expo export did not generate dist/index.html");
}

const expoEntryContent = fs.readFileSync(exportedEntryHtml, "utf8");
if (!expoEntryContent.includes("_expo/static")) {
  throw new Error(
    "[build-web] dist/index.html does not look like Expo SPA entry HTML; check app.json web.output"
  );
}

// 1. Preserve Expo Router SPA shell at dist/_expo_app.html for /editor & /admin
fs.writeFileSync(expoAppHtml, expoEntryContent, "utf8");
console.log("[build-web] Preserved Expo Router web shell at dist/_expo_app.html");

// 2. Copy static public/ site (including static public/index.html) into dist/
fs.cpSync(publicDir, distDir, { recursive: true, force: true });
console.log("[build-web] Copied static public/ files (index.html, css/, js/, assets/, *.html) into dist/");

const requiredFiles = [
  "index.html",
  "_expo_app.html",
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

console.log("[build-web] Build verified successfully.");
