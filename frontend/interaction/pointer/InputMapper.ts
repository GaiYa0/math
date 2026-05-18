import type { CssViewportMetrics } from '../../render/canvas/HiDPIRenderer.js';

/**
 * Pointer → CSS 逻辑坐标映射（避免各处重复 rect 数学）。
 */
export class InputMapper {
  pointerToCss(
    clientX: number,
    clientY: number,
    target: HTMLElement,
    metrics: CssViewportMetrics,
  ): { px: number; py: number } {
    const r = target.getBoundingClientRect();
    const px = ((clientX - r.left) / Math.max(1, r.width)) * metrics.cssW;
    const py = ((clientY - r.top) / Math.max(1, r.height)) * metrics.cssH;
    return { px, py };
  }

  normalize(px: number, py: number, metrics: CssViewportMetrics): { nx: number; ny: number } {
    return {
      nx: px / Math.max(1, metrics.cssW),
      ny: py / Math.max(1, metrics.cssH),
    };
  }
}
