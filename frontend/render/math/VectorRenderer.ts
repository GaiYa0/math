import type { VectorObject } from '../objects/VectorObject.js';

/** 批量向量箭头绘制（无临时数组分配）。 */
export class VectorRenderer {
  arrow(
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    strokeStyle: string,
    lineWidth: number,
  ): void {
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    const ang = Math.atan2(y1 - y0, x1 - x0);
    const h = 11;
    const a = Math.PI / 6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - h * Math.cos(ang - a), y1 - h * Math.sin(ang - a));
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - h * Math.cos(ang + a), y1 - h * Math.sin(ang + a));
    ctx.stroke();
    ctx.restore();
  }

  renderObjects(ctx: CanvasRenderingContext2D, vecs: VectorObject[], styles: string[]): void {
    for (let i = 0; i < vecs.length; i++) {
      const v = vecs[i]!;
      const tip = v.tip();
      const stroke = styles[i] ?? '#ffffff';
      this.arrow(ctx, v.x0, v.y0, tip.x, tip.y, stroke, 2.5);
    }
  }
}
