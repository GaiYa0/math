import type { AuditFinding, AuditReport } from './types.js';
import { finding } from './types.js';

/** 解析 TS 静态 import（简化版，不含动态 import）。 */
function collectRelativeImports(source: string): string[] {
  const out: string[] = [];
  const re = /\bfrom\s+['"](\.[^'"]+)['"]|import\s*\(\s*['"](\.[^'"]+)['"]\s*\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source)) !== null) {
    const p = m[1] ?? m[2];
    if (p) out.push(p);
  }
  return out;
}

function resolveImport(fromFile: string, rel: string): string {
  const base = fromFile.replace(/\/[^/]+$/, '');
  const parts = base.split('/').filter(Boolean);
  const seg = rel.split('/');
  for (const s of seg) {
    if (s === '..') parts.pop();
    else if (s !== '.' && s !== '') parts.push(s);
  }
  return parts.join('/');
}

function resolveKnownTarget(files: Record<string, string>, pathKey: string, rel: string): string | null {
  let raw = resolveImport(pathKey, rel);
  if (raw.endsWith('.js')) raw = `${raw.slice(0, -3)}.ts`;
  else if (!raw.endsWith('.ts')) raw = `${raw}.ts`;
  return files[raw] !== undefined ? raw : null;
}

/** 有向图回边检测（GRAY 栈）。 */
function detectBackEdges(adj: Map<string, string[]>): string[][] {
  const WHITE = 0;
  const GRAY = 1;
  const BLACK = 2;
  const color = new Map<string, number>();
  const edges: string[][] = [];

  const dfs = (u: string): void => {
    color.set(u, GRAY);
    for (const v of adj.get(u) ?? []) {
      const c = color.get(v) ?? WHITE;
      if (c === GRAY) edges.push([u, v]);
      else if (c === WHITE) dfs(v);
    }
    color.set(u, BLACK);
  };

  for (const k of adj.keys()) {
    if ((color.get(k) ?? WHITE) === WHITE) dfs(k);
  }
  return edges;
}

/**
 * 架构巡检：循环依赖、模块边界、Scene 耦合、State 泄漏风险。
 */
export class ArchitectureAudit {
  static readonly auditName = 'ArchitectureAudit';

  /**
   * @param files `canonical/path.ts`（无前导 ./）→ 源码
   */
  static run(files: Record<string, string>): AuditReport {
    const findings: AuditFinding[] = [];
    const adj = new Map<string, string[]>();

    for (const [pathKey, src] of Object.entries(files)) {
      const deps: string[] = [];
      for (const rel of collectRelativeImports(src)) {
        if (!rel.startsWith('.')) continue;
        const target = resolveKnownTarget(files, pathKey, rel);
        if (target) deps.push(target);
      }
      adj.set(pathKey, deps);
    }

    const back = detectBackEdges(adj);
    const seenEdge = new Set<string>();
    for (const [u, v] of back) {
      const sig = `${u}>${v}`;
      if (seenEdge.has(sig)) continue;
      seenEdge.add(sig);
      findings.push(
        finding(
          'arch-cycle',
          'error',
          'dependency-graph',
          `检测到模块循环依赖回边：${u} → ${v}`,
          '拆分共享类型到独立模块或改为依赖注入。',
        ),
      );
    }

    for (const [pathKey, src] of Object.entries(files)) {
      if (pathKey.includes('/scene/') && /from\s+['"][^'"]*\/vite\.config/.test(src)) {
        findings.push(
          finding(
            'arch-scene-vite',
            'error',
            'module-boundary',
            `Scene 引用构建配置：${pathKey}`,
            'Scene 不得依赖 Vite/webpack 配置。',
          ),
        );
      }
      if (pathKey.includes('/scene/') && /\bnew\s+StateManager\s*\(/.test(src)) {
        findings.push(
          finding(
            'arch-scene-state',
            'warn',
            'scene-coupling',
            `Scene 内直接构造 StateManager：${pathKey}`,
            '状态应通过 SceneHostContext.state 注入。',
          ),
        );
      }
      if (
        pathKey.includes('/state/') &&
        /document\.|window\.|localStorage/.test(src) &&
        !pathKey.includes('AnimationState')
      ) {
        findings.push(
          finding(
            'arch-state-dom',
            'warn',
            'state-leak',
            `State 层出现 DOM/BOM 引用：${pathKey}`,
            '避免在纯状态模块绑定浏览器全局，便于测试与 SSR。',
          ),
        );
      }
    }

    const critical = findings.some((f) => f.severity === 'critical');
    const errors = findings.some((f) => f.severity === 'error');
    return {
      name: ArchitectureAudit.auditName,
      findings,
      passed: !critical && !errors,
    };
  }
}
