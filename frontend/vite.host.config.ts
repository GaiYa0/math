import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

const aliases = {
  '@core': resolve(rootDir, 'core'),
  '@render': resolve(rootDir, 'render'),
  '@scene': resolve(rootDir, 'scene'),
  '@state': resolve(rootDir, 'state'),
  '@wasm': resolve(rootDir, 'wasm'),
  '@scripts': resolve(rootDir, 'scripts'),
};

/** Trunk 侧 TS 合一 bundle（输出至 host-build，供 index.html 引用）。 */
export default defineConfig({
  root: rootDir,
  resolve: { alias: aliases },
  build: {
    target: 'es2022',
    lib: {
      entry: resolve(rootDir, 'scripts/bootstrap.ts'),
      name: 'CurvatureHost',
      formats: ['es'],
      fileName: () => 'curvature-host.js',
    },
    outDir: 'host-build',
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
