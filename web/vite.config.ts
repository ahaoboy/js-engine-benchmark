import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import analyzer from "vite-bundle-analyzer";

// https://vite.dev/config/
export default defineConfig({
  base: "https://ahaoboy.github.io/js-engine-benchmark/",
  plugins: [
    react(),
    analyzer({
      enabled: !!process.env["analyzer"],
    }),
  ],
});
