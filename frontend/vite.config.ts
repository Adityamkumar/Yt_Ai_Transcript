import { defineConfig, lazyPlugins } from "vite-plus"; // Forced reload to trigger re-bundling of three/@react-three/fiber
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import type { Plugin } from "vite";
import { visualizer } from "rollup-plugin-visualizer";

function gzipBuildAssets(): Plugin {
  return {
    name: "gzip-build-assets",
    async writeBundle(outputOptions) {
      if (!outputOptions.dir) return;

      async function compressAssets(directory: string) {
        const entries = await readdir(directory, { withFileTypes: true });

        for (const entry of entries) {
          const filePath = path.join(directory, entry.name);

          if (entry.isDirectory()) {
            await compressAssets(filePath);
          } else if (/\.(?:html|css|js|mjs)$/i.test(entry.name)) {
            const source = await readFile(filePath);
            await writeFile(`${filePath}.gz`, gzipSync(source));
          }
        }
      }

      await compressAssets(outputOptions.dir);
    },
  };
}

export default defineConfig({
  fmt: {},
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
  plugins: lazyPlugins(() => [
    react(),
    tailwindcss(),
    gzipBuildAssets(),
    visualizer({
      filename: "stats.html",
      open: false,
      gzipSize: true,
      brotliSize: true,
    }),
  ]),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    minify: true,
    cssMinify: true,
    rollupOptions: {
      output: {
        strictExecutionOrder: true,
        codeSplitting: {
          groups: [
            {
              name: "vendor-react",
              test: /node_modules[\\/](?:react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
              priority: 20,
              maxSize: 400 * 1024,
            },
            {
              name: "vendor-motion",
              test: /node_modules[\\/]framer-motion[\\/]/,
              priority: 15,
            },
            {
              name: "vendor-query",
              test: /node_modules[\\/]@tanstack[\\/]react-query[\\/]/,
              priority: 15,
            },
            {
              name: "vendor-pdf",
              test: /node_modules[\\/]@react-pdf[\\/]/,
              priority: 10,
              maxSize: 400 * 1024,
            },
          ],
        },
      },
    },
  },
});
