import type { WasmJsExports } from './WasmTypes.js';

/**
 * 异步装载 `.js` glue + `.wasm`（由 wasm-bindgen 协调）。
 *
 * 注意：HTML 里常写 `/pkg-wasm/curvature_space.js`，但若文件放在 `public/pkg-wasm`，
 * Vite 禁止在源码里对其 `import()`。此处映射到 **`frontend/pkg-wasm/`**（与 `npm run wasm` 输出一致）。
 */
export class WasmLoader {
  /** 将 meta / Trunk 常用 URL 转为 Vite 可解析的模块 URL。 */
  static resolveGlueUrl(requested: string): string {
    const t = requested.trim();
    if (t.startsWith('http://') || t.startsWith('https://')) {
      return t;
    }
    if (t.startsWith('/pkg-wasm/')) {
      const rest = t.slice('/pkg-wasm/'.length);
      return new URL(`../pkg-wasm/${rest}`, import.meta.url).href;
    }
    if (t === './curvature_space.js' || t === 'curvature_space.js') {
      return new URL('../pkg-wasm/curvature_space.js', import.meta.url).href;
    }
    return t;
  }

  /**
   * @param url wasm-bindgen 生成的主脚本 URL（与 `.wasm` 同目录部署）。
   */
  static async instantiate(url: string): Promise<WasmJsExports> {
    const resolved = WasmLoader.resolveGlueUrl(url);
    const mod = (await import(/* @vite-ignore */ resolved)) as WasmJsExports;
    await mod.default();
    return mod;
  }
}
