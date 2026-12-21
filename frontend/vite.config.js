import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function adminRewritePlugin() {
  return {
    name: "admin-rewrite",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === "/admin" || req.url === "/admin/") {
          req.url = "/admin.html";
        }
        next();
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), adminRewritePlugin()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5000",
      "/uploads": "http://localhost:5000"
    }
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
        admin: path.resolve(__dirname, "admin.html")
      }
    }
  }
});
