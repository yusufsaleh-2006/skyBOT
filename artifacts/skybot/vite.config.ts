import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

// PORT is only needed for the dev server, not during `vite build`
const port = process.env.PORT ? Number(process.env.PORT) : 5173;

// BASE_PATH controls the asset prefix — default to "/" when not set (e.g. on Render)
const basePath = process.env.BASE_PATH ?? "/";

// Only load Replit-specific dev tools when running inside a Replit environment
const isReplit = Boolean(process.env.REPL_ID);
const replitPlugins = isReplit && process.env.NODE_ENV !== "production"
  ? await Promise.all([
      import("@replit/vite-plugin-runtime-error-modal").then(m => m.default()),
      import("@replit/vite-plugin-cartographer").then(m =>
        m.cartographer({ root: path.resolve(import.meta.dirname, "..") })
      ),
      import("@replit/vite-plugin-dev-banner").then(m => m.devBanner()),
    ])
  : [];

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    tailwindcss(),
    ...replitPlugins,
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "@assets": path.resolve(import.meta.dirname, "..", "..", "attached_assets"),
    },
    dedupe: ["react", "react-dom"],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    port,
    strictPort: true,
    host: "0.0.0.0",
    allowedHosts: true,
    fs: { strict: true },
  },
  preview: {
    port,
    host: "0.0.0.0",
    allowedHosts: true,
  },
});
