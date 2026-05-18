import { VectorRenderer } from './VectorRenderer.js';
import type { CurveObject } from '../objects/CurveObject.js';
import type { VectorObject } from '../objects/VectorObject.js';

/**
 * Frenet 标架可视化 —— 动态向量长度平滑跟随引擎 alpha。
 */
export class FrenetRenderer {
  private readonly vecRenderer = new VectorRenderer();

  renderFrameAtIndex(
    ctx: CanvasRenderingContext2D,
    curve: CurveObject,
    index: number,
    tangentLen: number,
    normalLen: number,
    tangentVec: VectorObject,
    normalVec: VectorObject,
    alpha: number,
  ): void {
    const n = curve.sampleCount;
    if (index < 0 || index >= n) return;
    const ix = index * 2;
    const px = curve.xyCss[ix]!;
    const py = curve.xyCss[ix + 1]!;
    const tx = curve.tangentsCss[ix]!;
    const ty = curve.tangentsCss[ix + 1]!;
    const nx = curve.normalsCss[ix]!;
    const ny = curve.normalsCss[ix + 1]!;
    const amp = 0.62 + 0.38 * alpha;

    tangentVec.setEnds(px, py, px + tx * tangentLen * amp, py + ty * tangentLen * amp);
    tangentVec.w = 1;

    normalVec.setEnds(px, py, px + nx * normalLen * amp, py + ny * normalLen * amp);
    normalVec.w = 1;

    this.vecRenderer.arrow(ctx, px, py, tangentVec.x1, tangentVec.y1, '#78f5ff', 3);
    this.vecRenderer.arrow(ctx, px, py, normalVec.x1, normalVec.y1, '#ffb86c', 3);
  }

  renderTrailOsculant(ctx: CanvasRenderingContext2D, curve: CurveObject, stride: number, phase: number): void {
    const n = curve.sampleCount;
    ctx.save();
    ctx.globalAlpha = 0.45;
    for (let i = stride; i < n - 1; i += stride) {
      const f = 0.5 + 0.5 * Math.sin(phase + i * 0.31);
      const ix = i * 2;
      const px = curve.xyCss[ix]!;
      const py = curve.xyCss[ix + 1]!;
      const tx = curve.tangentsCss[ix]!;
      const ty = curve.tangentsCss[ix + 1]!;
      ctx.strokeStyle = `rgba(130,220,255,${0.25 + 0.35 * f})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + tx * (26 + 18 * f), py + ty * (26 + 18 * f));
      ctx.stroke();
    }
    ctx.restore();
  }
}
