import type { CurveObject } from '../../render/objects/CurveObject.js';

/**
 * 悬停语义：曲线邻近 / κ 热点反馈。
 */
export class HoverController {
  /**
   * @returns 最近样本索引与曲线参数 t∈[0,1]
   */
  sampleCurve(curve: CurveObject, px: number, py: number, threshPx: number): {
    near: boolean;
    t: number | null;
    index: number | null;
  } {
    const n = curve.sampleCount;
    const xy = curve.xyCss;
    if (n < 2) return { near: false, t: null, index: null };
    let best = Infinity;
    let bestI = 0;
    for (let i = 0; i < n; i++) {
      const ix = i * 2;
      const dx = px - xy[ix]!;
      const dy = py - xy[ix + 1]!;
      const d2 = dx * dx + dy * dy;
      if (d2 < best) {
        best = d2;
        bestI = i;
      }
    }
    const dist = Math.sqrt(best);
    const t = n > 1 ? bestI / (n - 1) : 0;
    return {
      near: dist <= threshPx,
      t,
      index: dist <= threshPx ? bestI : null,
    };
  }
}
