import type { KnowledgeGraph } from '../../knowledge/graph/KnowledgeGraph.js';
import { LearningPath } from './LearningPath.js';
import type { ProgressTracker } from './ProgressTracker.js';

/**
 * 叙事路径编排：与 Scroll / Scene 弱耦合，仅暴露查询接口。
 */
export class PathManager {
  constructor(
    private readonly graph: KnowledgeGraph,
    private readonly progress: ProgressTracker,
  ) {
    LearningPath.validateAgainstCatalog();
  }

  currentFocusLabel(): string | null {
    const id = LearningPath.nextTarget(this.masteredSet());
    if (!id) return '路径完成';
    return this.graph.getNode(id)?.title ?? id;
  }

  progress01(): number {
    return LearningPath.progress01(this.masteredSet());
  }

  private masteredSet(): ReadonlySet<string> {
    const m = new Set<string>();
    for (const id of LearningPath.DEFAULT_SEQUENCE) {
      if (this.progress.hasMastered(id)) m.add(id);
    }
    return m;
  }

  /** 用户主动对齐路径：将下一目标标记为 study（进入学习幕）。 */
  alignStudyToNext(): string | null {
    const id = LearningPath.nextTarget(this.masteredSet());
    if (id) this.progress.study(id);
    return id;
  }
}
