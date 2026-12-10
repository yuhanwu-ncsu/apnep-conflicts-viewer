import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function binaryTileRequests(server) {
  server.middlewares.use((request, _response, next) => {
    // Sparse tiles must reach the normal 404 handler, never the HTML app fallback.
    if (/\/tiles\/[^?]+\.pbf(?:\?|$)/.test(request.url || "")) request.headers.accept = "application/x-protobuf";
    next();
  });
}

export default defineConfig({
  cacheDir: ".vite-cache",
  base: "./",
  build: { license: { fileName: "THIRD_PARTY_SOFTWARE_LICENSES.md" } },
  plugins: [react(), { name: "binary-tile-requests", configureServer: binaryTileRequests, configurePreviewServer: binaryTileRequests }],
  server: { host: "127.0.0.1" },
});
