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
          if (body.length > 8 * 1024 * 1024) {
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
            const targetFile = path.join(__dirname, "src", "data", "siteContent.json");
            fs.mkdirSync(path.dirname(targetFile), { recursive: true });
            fs.writeFileSync(targetFile, JSON.stringify(parsed, null, 2) + "\n", "utf8");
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
