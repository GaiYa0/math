/**
 * wasm-pack 产物自检：确保 glue + wasm 存在，避免 Vite 构建静默失败。
 */
import { access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'wasm');
const required = ['math_wasm.js', 'math_wasm_bg.wasm'];

async function main() {
  for (const name of required) {
    await access(join(root, name));
  }
}

main().catch(() => {
  console.error(
    '[check-wasm-artifacts] 缺少 WASM 产物。请先运行: npm run wasm',
  );
  process.exit(1);
});
