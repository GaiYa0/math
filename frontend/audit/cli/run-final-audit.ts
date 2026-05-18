/**
 * Node：递归读取 frontend 目录内全部 TS 源文件并运行巡检套件。
 * 命令：npm run audit:final
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { runAuditSuite } from '../runAuditSuite.js';

const SKIP_DIR = new Set(['node_modules', 'dist', 'pkg-wasm', 'legacy', 'dist-trunk']);

const cwd = process.cwd();
const frontendRoot = join(cwd, 'frontend');
const frontendNorm = frontendRoot.split('\\').join('/');

function walkTs(dir: string, acc: Record<string, string>): void {
  const dirNorm = dir.split('\\').join('/');
  for (const name of readdirSync(dir)) {
    if (SKIP_DIR.has(name)) continue;
    const p = join(dir, name);
    if (name === 'src' && dirNorm === frontendNorm) continue;
    const st = statSync(p);
    if (st.isDirectory()) walkTs(p, acc);
    else if (name.endsWith('.ts') && !name.endsWith('.d.ts')) {
      const norm = p.split('\\').join('/');
      acc[norm] = readFileSync(p, 'utf8');
    }
  }
}

const files: Record<string, string> = {};
walkTs(frontendRoot, files);

let variablesCss = '';
try {
  variablesCss =
    readFileSync(join(frontendRoot, 'styles', 'variables.css'), 'utf8') +
    '\n' +
    readFileSync(join(frontendRoot, 'styles', 'theme.css'), 'utf8');
} catch {
  /* optional */
}

const report = runAuditSuite({
  frontendTsFiles: files,
  variablesCss,
});

console.log(JSON.stringify(report, null, 2));
if (!report.passed) process.exit(1);
