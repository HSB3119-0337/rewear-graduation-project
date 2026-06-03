import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";
import tsconfigPaths from "vite-tsconfig-paths";

const RENDER_API = "https://rewear-style.onrender.com";

export default defineConfig({
  plugins: [tsconfigPaths(), tanstackStart(), react(), tailwindcss(), nitro()],
  server: {
    proxy: {
      "/api": { target: RENDER_API, changeOrigin: true, secure: true },
      "/uploads": { target: RENDER_API, changeOrigin: true, secure: true },
    },
  },
});
