import { defineConfig } from "vite";

export default defineConfig({
  // Base relativa: o site é servido em https://manoelvictord.github.io/luz-caiu/
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
  },
});
