import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Supports GitHub Pages subpath builds via VITE_BASE_PATH
export default defineConfig({
  base: process.env.VITE_BASE_PATH || "./",
  plugins: [react()],
  server: {
    port: 5173,
  },
});
