import type { KnowledgeGraph } from '../../knowledge/graph/KnowledgeGraph.js';
import type { KnowledgeProgressState } from '../../knowledge/graph/KnowledgeNode.js';

/** 入口种子：无前置亦可探索的起始概念。 */
const SEED_UNLOCKED = new Set<string>(['parametric-curve']);

export interface UnlockProjectionSource {
  hasStudied(id: string): boolean;
  hasMastered(id: string): boolean;
}

/**
 * 将持久进度映射为节点的 unlockState / progressState。
 */
export class KnowledgeUnlock {
  /** 检测循环依赖（三色 DFS）。 */
  static detectCycles(graph: KnowledgeGraph): string[][] {
    const cycles: string[][] = [];
    const color = new Map<string, 0 | 1 | 2>();
    const path: string[] = [];

    const dfs = (id: string) => {
      const st = color.get(id) ?? 0;
      if (st === 1) {
        const i = path.indexOf(id);
        if (i >= 0) cycles.push([...path.slice(i), id]);
        return;
      }
      if (st === 2) return;
      color.set(id, 1);
      path.push(id);
      for (const e of graph.neighborsOut(id)) {
        dfs(e.toId);
      }
      path.pop();
      color.set(id, 2);
    };

    for (const n of graph.nodes) {
      if ((color.get(n.id) ?? 0) === 0) dfs(n.id);
    }
    return cycles;
  }

  apply(graph: KnowledgeGraph, src: UnlockProjectionSource): void {
    for (const n of graph.nodes) {
      const prereqOk =
        n.prerequisites.length === 0 ||
        n.prerequisites.every((p) => src.hasStudied(p) || src.hasMastered(p));
      const seeded = SEED_UNLOCKED.has(n.id);
      n.unlockState = seeded || prereqOk;

      let ps: KnowledgeProgressState = 'locked';
      if (!n.unlockState) ps = 'locked';
      else if (src.hasMastered(n.id)) ps = 'mastered';
      else if (src.hasStudied(n.id)) ps = 'in_progress';
      else ps = 'available';
      n.progressState = ps;
    }
  }
}
