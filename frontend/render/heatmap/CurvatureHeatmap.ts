import type { CurveObject } from '../objects/CurveObject.js';
import { GradientMap } from './GradientMap.js';
import { HeatmapRenderer } from './HeatmapRenderer.js';

/**
 * 将 κ 归一化到稳健区间 → Gradient LUT。
 */
export class CurvatureHeatmap {
  readonly gradient = new GradientMap();
  private readonly heat = new HeatmapRenderer();
  /** κ 归一化scratch：`tVals[i] ∈ [0,1]` */
  private readonly tScratch = new Float64Array(4096);

  /**
   * 计算分段热力权重（基于相邻样本 κ 分位数缩放）。
   */
  normalizeFromCurve(curve: CurveObject): Float64Array {
    const m = curve.sampleCount;
    if (m < 2) return this.tScratch;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < m; i++) {
      const k = Math.abs(curve.kappa[i]!);
      lo = Math.min(lo, k);
      hi = Math.max(hi, k);
    }
    const span = hi - lo + 1e-12;
    for (let i = 0; i < m; i++) {
      this.tScratch[i] = (Math.abs(curve.kappa[i]!) - lo) / span;
    }
    return this.tScratch.subarray(0, m);
  }

  renderRibbon(graphCtx: CanvasRenderingContext2D, curve: CurveObject): void {
    const tv = this.normalizeFromCurve(curve);
    this.heat.strokeRibbon(graphCtx, curve.xyCss.subarray(0, curve.sampleCount * 2), tv, this.gradient, 16);
  }

  renderFine(graphCtx: CanvasRenderingContext2D, curve: CurveObject): void {
    const tv = this.normalizeFromCurve(curve);
    this.heat.strokeHeatSegments(graphCtx, curve.xyCss.subarray(0, curve.sampleCount * 2), tv, this.gradient, {
      lineWidth: 5,
      globalAlpha: 0.85,
    });
  }

  paletteSample(u: number): string {
    return this.gradient.sample(u);
  }
}
