import type { CurveObject } from '../objects/CurveObject.js';

/**
 * 数学画布基底网格 —— 低对比深色科技感。
 */
export class GridRenderer {
  render(ctx: CanvasRenderingContext2D, cssW: number, cssH: number, phase = 0): void {
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = '#6cb8ff';
    ctx.lineWidth = 1;
    const step = 44;
    const off = (phase * 18) % step;
    for (let x = off; x < cssW; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, cssH);
      ctx.stroke();
    }
    for (let y = off; y < cssH; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cssW, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
