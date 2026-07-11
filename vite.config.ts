/// <reference types="vitest/config" />
import path from "path"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

export default defineConfig({
  // Served from https://<user>.github.io/gitgraph-studio/ on GitHub Pages, so assets
  // must resolve under the /gitgraph-studio/ subpath. (Use "/" for a root/custom-domain deploy.)
  base: "/gitgraph-studio/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    css: true,
    passWithNoTests: true,
  },
})
