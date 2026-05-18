/**
 * 交互快照（宿主指针 → 数学坐标映射前的规范化输入）。
 */
export interface InteractionSnapshot {
  /** 是否有拖拽语义（实验区稍后接线）。 */
  dragging: boolean;
  /** [0,1]×[0,1] 归一化屏坐标；未按下时为 null。 */
  pointerNormalized: { x: number; y: number } | null;
  /** 实验区控制点悬停索引（无命中为 null）。 */
  hoverControlIndex: number | null;
  /** 指针靠近采样曲线（阈值命中）。 */
  hoverNearCurve: boolean;
  /** 曲线最近点的段参数化近似 ∈[0,1]，用于 Tooltip / 热力反馈。 */
  curveHoverT: number | null;
  /** 最近一次指针 CSS 坐标（逻辑像素）。 */
  pointerCss: { x: number; y: number } | null;
}

export function createInteractionSnapshot(): InteractionSnapshot {
  return {
    dragging: false,
    pointerNormalized: null,
    hoverControlIndex: null,
    hoverNearCurve: false,
    curveHoverT: null,
    pointerCss: null,
  };
}
