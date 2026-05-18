import type { CurveObject } from '../objects/CurveObject.js';
import type { GradientMap } from '../heatmap/GradientMap.js';

/**
 * κ 几何可视化：方向（法向）、密切圆草图、半径标注色彩映射。
 */
export class CurvatureRenderer {
  renderDirections(
    ctx: CanvasRenderingContext2D,
    curve: CurveObject,
    map: GradientMap,
    stride: number,
    scale: number,
  ): void {
    const n = curve.sampleCount;
    if (n < 3) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = stride; i < n - stride; i += stride) {
      const ix = i * 2;
      const px = curve.xyCss[ix]!;
      const py = curve.xyCss[ix + 1]!;
      const nx = curve.normalsCss[ix]!;
      const ny = curve.normalsCss[ix + 1]!;
      const k = Math.abs(curve.kappa[i]!);
      const mag = Math.min(scale * Math.sqrt(k + 1e-9), 96);
      const sign = Math.sign(curve.kappa[i]!);
      const u = Math.min(1, k / (k + 5e-4));
      ctx.strokeStyle = map.sample(u);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + nx * mag * sign, py + ny * mag * sign);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderOsculatingCircles(ctx: CanvasRenderingContext2D, curve: CurveObject, map: GradientMap, stride: number): void {
    const n = curve.sampleCount;
    ctx.save();
    ctx.globalAlpha = 0.35;
    for (let i = stride; i < n - stride; i += stride) {
      const k = curve.kappa[i]!;
      const rho = 1 / (Math.abs(k) + 1e-9);
      if (!Number.isFinite(rho) || rho > 8000) continue;
      const ix = i * 2;
      const px = curve.xyCss[ix]!;
      const py = curve.xyCss[ix + 1]!;
      const nx = curve.normalsCss[ix]!;
      const ny = curve.normalsCss[ix + 1]!;
      const cx = px + nx * rho * Math.sign(k);
      const cy = py + ny * rho * Math.sign(k);
      const u = Math.min(1, Math.abs(k) / (Math.abs(k) + 5e-4));
      ctx.strokeStyle = map.sample(u);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(cx, cy, rho, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
