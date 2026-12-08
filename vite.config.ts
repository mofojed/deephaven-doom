import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

// https://vitejs.dev/config/
export default defineConfig(() => {
  return {
    plugins: [react()],
    base: "/deephaven-doom/",
    build: {
      rollupOptions: {
        // index.html is the site, which shows the pages in bench.html in an iframe.
        // scripts/benchmark.mjs loads the pages in bench.html on their own.
        input: {
          main: resolve(__dirname, "index.html"),
          bench: resolve(__dirname, "bench.html"),
        },
      },
    },
  };
});
