import { fileURLToPath, URL } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    target: "es2022",
    // Kept out of the scripts, however small: the map's data waits until someone asks for it,
    // the logos until they scroll into view.
    assetsInlineLimit: (file) => (/\.json$|\/logo-/.test(file) ? false : undefined),
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
