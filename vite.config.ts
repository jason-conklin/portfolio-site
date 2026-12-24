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
    // One address for the résumé, whatever its version. With a hash in its name, a tab opened
    // before an update would ask for a file that is gone, and get the home page instead.
    rollupOptions: {
      output: {
        assetFileNames: ({ name }) =>
          name?.endsWith(".pdf") ? "[name][extname]" : "assets/[name]-[hash][extname]",
      },
    },
    assetsInlineLimit: (file) => (/\.json$|\/logo-/.test(file) ? false : undefined),
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
