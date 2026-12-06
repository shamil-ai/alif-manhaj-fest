// Only activates on Android/Termux where lightningcss lacks a native .node binary.
// On Linux (Vercel), macOS, and Windows, delegates directly to NativeWind unchanged.
if (process.platform === "android") {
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

module.exports = require("react-native-css-interop/dist/metro/transformer");
