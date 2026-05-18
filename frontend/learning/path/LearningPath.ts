import { KNOWLEDGE_NODE_IDS } from '../../knowledge/graph/KnowledgeGraph.js';

/**
 * 默认叙事路径（拓扑兼容顺序）：从参数化表达走向空间曲线综合。
 */
export class LearningPath {
  /** 推荐的学习序列（与图谱 prerequisites 一致）。 */
  static readonly DEFAULT_SEQUENCE: readonly string[] = [
    'parametric-curve',
    'derivative',
    'second-derivative',
    'curvature-definition',
    'radius-of-curvature',
    'geometric-curve',
    'bezier',
    'frenet-frame',
    'curvature-application',
    'space-curve',
  ];

  static validateAgainstCatalog(): void {
    const set = new Set(KNOWLEDGE_NODE_IDS as unknown as string[]);
    for (const id of LearningPath.DEFAULT_SEQUENCE) {
      if (!set.has(id)) throw new Error(`LearningPath: unknown node '${id}'`);
    }
  }

  /** @returns [0,1] 基于已掌握节点占序列长度比例 */
  static progress01(masteredIds: ReadonlySet<string>): number {
    const n = LearningPath.DEFAULT_SEQUENCE.length;
    if (!n) return 0;
    let c = 0;
    for (const id of LearningPath.DEFAULT_SEQUENCE) {
      if (masteredIds.has(id)) c++;
    }
    return c / n;
  }

  /** 下一个待掌握节点（序列中最早未掌握）。 */
  static nextTarget(masteredIds: ReadonlySet<string>): string | null {
    for (const id of LearningPath.DEFAULT_SEQUENCE) {
      if (!masteredIds.has(id)) return id;
    }
    return null;
  }
}
