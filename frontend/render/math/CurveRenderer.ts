import type { CurveObject } from '../objects/CurveObject.js';

/**
 * 参数曲线 / Bézier 采样折线的平滑矢量化绘制。
 */
export class CurveRenderer {
  /** 二次 midpoint 平滑（CPU 端一次性路径）。 */
  smoothStroke(
    ctx: CanvasRenderingContext2D,
    curve: CurveObject,
    strokeStyle: string,
    lineWidth: number,
    dashPhase: number,
  ): void {
    const n = curve.sampleCount;
    const xy = curve.xyCss;
    if (n < 2) return;
    ctx.save();
    if (n === 2) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.setLineDash([18, 11]);
      ctx.lineDashOffset = dashPhase;
      ctx.beginPath();
      ctx.moveTo(xy[0]!, xy[1]!);
      ctx.lineTo(xy[2]!, xy[3]!);
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash([18, 11]);
    ctx.lineDashOffset = dashPhase;
    ctx.beginPath();
    ctx.moveTo(xy[0]!, xy[1]!);
    for (let i = 1; i < n - 1; i++) {
      const ix = i * 2;
      const mx = (xy[ix]! + xy[ix + 2]!) * 0.5;
      const my = (xy[ix + 1]! + xy[ix + 3]!) * 0.5;
      ctx.quadraticCurveTo(xy[ix]!, xy[ix + 1]!, mx, my);
    }
    const la = (n - 1) * 2;
    ctx.lineTo(xy[la]!, xy[la + 1]!);
    ctx.stroke();
    ctx.restore();
  }

  linearStroke(
    ctx: CanvasRenderingContext2D,
    xy: Float64Array,
    count: number,
    strokeStyle: string,
    lineWidth: number,
  ): void {
    const doubles = count * 2;
    if (doubles < 4) return;
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(xy[0]!, xy[1]!);
    for (let i = 2; i < doubles; i += 2) {
      ctx.lineTo(xy[i]!, xy[i + 1]!);
    }
    ctx.stroke();
    ctx.restore();
  }
}
