/**
 * 有向加权边：叙事流向 + 渲染相位（流动动画）。
 */
export interface KnowledgeEdge {
  readonly id: string;
  readonly fromId: string;
  readonly toId: string;
  /** 语义权重（影响描边粗细 / 粒子速度）。 */
  readonly weight: number;
  /** 是否渲染箭头方向感（画布侧用渐变相位表达）。 */
  readonly directional: boolean;
  /** 流动动画相位累加器。 */
  flowPhase: number;
}

export function createKnowledgeEdge(
  fromId: string,
  toId: string,
  weight = 1,
  directional = true,
): KnowledgeEdge {
  const id = `${fromId}→${toId}`;
  return { id, fromId, toId, weight, directional, flowPhase: Math.random() };
}
