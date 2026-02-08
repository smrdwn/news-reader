import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5176,
    proxy: {
      "/.netlify/functions/news-all": {
        target: "http://localhost:5177",
        changeOrigin: true,
        rewrite: (path) => path.replace("/.netlify/functions/news-all", "/api/news/all")
      },
      "/.netlify/functions/health": {
        target: "http://localhost:5177",
        changeOrigin: true,
        rewrite: (path) => path.replace("/.netlify/functions/health", "/api/health")
      }
    }
  }
});
