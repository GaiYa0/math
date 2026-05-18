/**
 * 知识图谱顶点：几何叙事态 + 进度镜像（渲染层再投影到画布）。
 */
export type KnowledgeCategory =
  | 'foundation'
  | 'curve'
  | 'differential'
  | 'frame'
  | 'application';

/** 与解锁器 / HUD 对齐的进度枚举。 */
export type KnowledgeProgressState = 'locked' | 'available' | 'in_progress' | 'mastered';

export interface KnowledgeNode {
  readonly id: string;
  readonly title: string;
  readonly category: KnowledgeCategory;
  /** 前置知识（有向边来源）；用于 DAG 校验与解锁。 */
  readonly prerequisites: readonly string[];
  /** 逻辑坐标（布局器写入）。 */
  position: { x: number; y: number };
  /** 速度缓冲（力导向）。 */
  velocity: { x: number; y: number };
  /** 运行态：由 ProgressTracker + KnowledgeUnlock 投影。 */
  unlockState: boolean;
  progressState: KnowledgeProgressState;
  /** 脉冲相位 [0,1)。 */
  pulsePhase: number;
}

export function createKnowledgeNode(
  partial: Omit<KnowledgeNode, 'position' | 'velocity' | 'unlockState' | 'progressState' | 'pulsePhase'> & {
    position?: { x: number; y: number };
  },
): KnowledgeNode {
  return {
    ...partial,
    prerequisites: [...partial.prerequisites],
    position: partial.position ?? { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    unlockState: false,
    progressState: 'locked',
    pulsePhase: Math.random(),
  };
}
