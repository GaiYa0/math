import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** 配置所在目录 = frontend/（与仓库根解耦） */
const rootDir = fileURLToPath(new URL('.', import.meta.url));

/** Trunk 占用根目录 `index.html`；`vite dev` 默认也会打开它并指向缺失的 WASM。统一到 Vite 入口。 */
function devCurvatureEntry(): Plugin {
  return {
    name: 'curvature-vite-entry',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const pathname = req.url?.split('?')[0];
        if (pathname === '/' || pathname === '/index.html') {
          const q = req.url?.includes('?') ? `?${req.url!.split('?')[1]}` : '';
          req.url = `/index.vite.html${q}`;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  /** 显式锁定 root，避免从仓库根启动 Vite 时路径错乱 */
  root: rootDir,
  publicDir: 'public',
  plugins: [devCurvatureEntry()],
  resolve: {
    alias: {
      '@': resolve(rootDir, 'src'),
      '@scripts': resolve(rootDir, 'scripts'),
      '@core': resolve(rootDir, 'core'),
      '@render': resolve(rootDir, 'render'),
      '@scene': resolve(rootDir, 'scene'),
      '@state': resolve(rootDir, 'state'),
      '@wasm': resolve(rootDir, 'wasm'),
    },
  },
  server: {},
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      /** Trunk 占用 index.html；Vite 使用并行入口 */
      input: resolve(rootDir, 'index.vite.html'),
    },
  },
});
