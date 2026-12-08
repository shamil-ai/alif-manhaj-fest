const __fs=require("fs"),__path=require("path"),__cDir=__path.resolve(__dirname,"node_modules/react-native-css-interop/.cache");try{__fs.mkdirSync(__cDir,{recursive:true});if(!__fs.existsSync(__path.join(__cDir,"web.css")))__fs.writeFileSync(__path.join(__cDir,"web.css"),"");}catch{}
const { getDefaultConfig } = require("expo/metro-config");

const isAndroidHost = process.platform === "android";

// Only activate the lightningcss fallback when running Metro directly on Android/Termux.
// Normal Linux (Vercel), macOS, and Windows builds use native lightningcss untouched.
if (isAndroidHost) {
  try {
    require("lightningcss");
  } catch {
    const Module = require("module");
    const origLoad = Module._load;
    Module._load = function (request, parent, isMain) {
      if (request === "lightningcss") {
        return {
          transform: ({ code }) => ({
            code: Buffer.isBuffer(code) ? code : Buffer.from(String(code ?? "")),
            warnings: [],
            dependencies: [],
          }),
          browserslistToTargets: () => ({}),
          Features: {},
        };
      }
      return origLoad.apply(this, arguments);
    };
  }
}

const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
const nativeWindConfig = withNativeWind(config, { input: "./global.css" });

if (isAndroidHost) {
  nativeWindConfig.transformerPath = require.resolve("./metro-worker-transformer");
}

const fs = require("fs");
const path = require("path");

nativeWindConfig.server = {
  ...nativeWindConfig.server,
  enhanceMiddleware: (middleware) => {
    return (req, res, next) => {
      if (req.method === "POST" && req.url === "/__editor/sync-content") {
        let body = "";
        let aborted = false;
        req.on("data", (chunk) => {
          if (aborted) return;
          body += chunk;
          if (body.length > 32 * 1024 * 1024) {
            aborted = true;
            body = "";
            res.statusCode = 413;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: false, error: "Payload too large" }));
          }
        });
        req.on("end", () => {
          if (aborted || res.writableEnded) return;
          try {
            const parsed = JSON.parse(body);
            const assets = Array.isArray(parsed && parsed.assets) ? parsed.assets : [];
            for (const asset of assets) {
              if (!asset || typeof asset !== "object") continue;
              const rel = String(asset.repoPath || "").replace(/\\/g, "/").replace(/^\/+/, "");
              const m = /^public\/uploads\/(images|fonts|icons|media)\/([a-zA-Z0-9._-]+)$/.exec(rel);
              const rawB64 = String(asset.contentBase64 || "").replace(/^data:[^;]+;base64,/, "").trim();
              if (!m || !rawB64 || m[2].includes("..")) continue;
              const absAssetPath = path.join(__dirname, "public", "uploads", m[1], m[2]);
              fs.mkdirSync(path.dirname(absAssetPath), { recursive: true });
              fs.writeFileSync(absAssetPath, Buffer.from(rawB64, "base64"));
            }

            if (parsed && (parsed.snapshot || parsed.doc)) {
              const snapshot = parsed && parsed.snapshot ? parsed.snapshot : parsed;
              const slugRaw = parsed && typeof parsed.slug === "string" ? parsed.slug : "";
              const safeSlug = slugRaw
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9-]+/g, "-")
                .replace(/^-+|-+$/g, "");

              const targetFile = path.join(__dirname, "src", "data", "siteContent.json");
              fs.mkdirSync(path.dirname(targetFile), { recursive: true });
              fs.writeFileSync(targetFile, JSON.stringify(snapshot, null, 2) + "\n", "utf8");

              const pubSnap = path.join(__dirname, "public", "data", "site-snapshot.json");
              fs.mkdirSync(path.dirname(pubSnap), { recursive: true });
              fs.writeFileSync(pubSnap, JSON.stringify(snapshot, null, 2) + "\n", "utf8");

              if (safeSlug && parsed && parsed.doc) {
                const pageSnap = path.join(__dirname, "src", "data", "synced-pages", `${safeSlug}.json`);
                fs.mkdirSync(path.dirname(pageSnap), { recursive: true });
                fs.writeFileSync(pageSnap, JSON.stringify(parsed.doc, null, 2) + "\n", "utf8");
              }
            }

            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: true }));
          } catch (err) {
            res.statusCode = 400;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
        return;
      }
      return middleware(req, res, next);
    };
  },
};

const __cfg=nativeWindConfig;__cfg.watchFolders=[...(__cfg.watchFolders||[]),__cDir];module.exports=__cfg;
