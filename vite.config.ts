import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { componentTagger } from "lovable-tagger";

const V2_VIDEOS_VIRTUAL_ID = "virtual:v2-videos";
const V2_VIDEOS_RESOLVED_ID = `\0${V2_VIDEOS_VIRTUAL_ID}`;
const VIDEO_FILE_PATTERN = /\.(mp4|webm|mov)$/i;

/**
 * Exposes all video URLs inside `public/assets/videos/v2` via `virtual:v2-videos`
 * and invalidates the module on dev file changes so newly added clips appear automatically.
 */
function v2VideosManifestPlugin(): Plugin {
  const v2Dir = path.resolve(__dirname, "public/assets/videos/v2");

  const readManifest = (): string[] => {
    if (!fs.existsSync(v2Dir)) return [];
    return fs
      .readdirSync(v2Dir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && VIDEO_FILE_PATTERN.test(entry.name))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b))
      .map((fileName) => `/assets/videos/v2/${encodeURIComponent(fileName)}`);
  };

  return {
    name: "v2-videos-manifest",
    resolveId(id) {
      if (id === V2_VIDEOS_VIRTUAL_ID) return V2_VIDEOS_RESOLVED_ID;
      return null;
    },
    load(id) {
      if (id !== V2_VIDEOS_RESOLVED_ID) return null;
      const urls = readManifest();
      return `export default ${JSON.stringify(urls)};`;
    },
    configureServer(server) {
      if (!fs.existsSync(v2Dir)) {
        fs.mkdirSync(v2Dir, { recursive: true });
      }
      server.watcher.add(v2Dir);

      const handleFsEvent = (filePath: string) => {
        if (!filePath.startsWith(v2Dir) || !VIDEO_FILE_PATTERN.test(filePath)) return;
        const mod = server.moduleGraph.getModuleById(V2_VIDEOS_RESOLVED_ID);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: "full-reload" });
        }
      };

      server.watcher.on("add", handleFsEvent);
      server.watcher.on("unlink", handleFsEvent);
    },
  };
}

const DEV_BACKEND_TARGET = "http://127.0.0.1:5000";

function bypassHtmlNavigation(req: { method?: string; headers?: { accept?: string }; url?: string }) {
  if (req.method === "GET" && req.headers?.accept?.includes("text/html")) {
    return req.url;
  }
  return null;
}

export default defineConfig(({ mode }) => ({
  assetsInclude: ["**/*.glb"],
  server: {
    host: "::",
    port: 8080,
    proxy: {
      "/api": { target: DEV_BACKEND_TARGET, changeOrigin: true },
      "/logout": { target: DEV_BACKEND_TARGET, changeOrigin: true },
      "/register": { target: DEV_BACKEND_TARGET, changeOrigin: true, bypass: bypassHtmlNavigation },
      "/login": { target: DEV_BACKEND_TARGET, changeOrigin: true, bypass: bypassHtmlNavigation },
      "/request-password-reset": { target: DEV_BACKEND_TARGET, changeOrigin: true },
      "/reset-password": { target: DEV_BACKEND_TARGET, changeOrigin: true, bypass: bypassHtmlNavigation },
      "/verify-instagram": { target: DEV_BACKEND_TARGET, changeOrigin: true },
    },
  },
  plugins: [
    v2VideosManifestPlugin(),
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
