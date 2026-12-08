import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "tailwindcss";

function applyHybridEditorRouting(middlewares: {
  use: (fn: (req: { url?: string }, res: unknown, next: () => void) => void) => void;
}) {
  middlewares.use((req, _res, next) => {
    const rawUrl = req.url || "/";
    const pathname = rawUrl.split("?")[0];
    if (pathname === "/") {
      const query = rawUrl.includes("?") ? rawUrl.slice(rawUrl.indexOf("?")) : "";
      req.url = `/index.html${query}`;
    } else if (pathname === "/editor" || pathname === "/editor/") {
      const query = rawUrl.includes("?") ? rawUrl.slice(rawUrl.indexOf("?")) : "";
      req.url = `/editor-app.html${query}`;
    }
    next();
  });
}

function hybridEditorRoutingPlugin(): Plugin {
  return {
    name: "hybrid-editor-routing",
    configureServer(server) {
      applyHybridEditorRouting(server.middlewares);
    },
    configurePreviewServer(server) {
      applyHybridEditorRouting(server.middlewares);
    },
  };
}

function lucideWebSvgPlugin(): Plugin {
  const shimPath = path.resolve(__dirname, "src/shims/lucide-create-icon.tsx");
  return {
    name: "lucide-web-svg",
    enforce: "pre",
    resolveId(source, importer) {
      if (
        source.includes("createLucideIcon") &&
        (source.includes("lucide-react-native") ||
          (importer && importer.includes("lucide-react-native")))
      ) {
        return shimPath;
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [
    hybridEditorRoutingPlugin(),
    lucideWebSvgPlugin(),
    react({
      jsxImportSource: "@/shims",
    }),
  ],
  publicDir: "public",
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@app": path.resolve(__dirname, "app"),
      "@react-native/assets-registry/registry": path.resolve(__dirname, "src/shims/assets-registry.ts"),
      "react-native/Libraries/Utilities/codegenNativeComponent": require.resolve("./rn-shim.js"),
      "react-native/Libraries/Utilities/codegenNativeCommands": require.resolve("./rn-shim.js"),
      "react-native": require.resolve("./rn-web-shim.js"),
      "expo-router": path.resolve(__dirname, "src/shims/expo-router.ts"),
      "lucide-react-native/dist/esm/createLucideIcon.js": path.resolve(
        __dirname,
        "src/shims/lucide-create-icon.tsx"
      ),
    },
    extensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".jsx", ".js"],
  },
  optimizeDeps: {
    exclude: ["react-native", "lucide-react-native"],
  },
  define: {
    global: "globalThis",
    __DEV__: JSON.stringify(process.env.NODE_ENV !== "production"),
    "process.env.EXPO_PUBLIC_SUPABASE_URL": JSON.stringify(
      process.env.EXPO_PUBLIC_SUPABASE_URL || "https://xlqysqfwixlgfsoedukt.supabase.co"
    ),
    "process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY": JSON.stringify(
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhscXlzcWZ3aXhsZ2Zzb2VkdWt0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMTg3OTcsImV4cCI6MjExMTY5NDc5N30.hrSsOJir_J_c4XzQMLPj2jrHlECXTq3Ea7KA5FaYBAk"
    ),
    "process.env.EXPO_PUBLIC_GITHUB_REPO": JSON.stringify(
      process.env.EXPO_PUBLIC_GITHUB_REPO || ""
    ),
  },
  css: {
    postcss: {
      plugins: [tailwindcss()],
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        editor: path.resolve(__dirname, "editor-app.html"),
      },
    },
  },
});
