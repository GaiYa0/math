/**
 * 2D 路径发光封装：`shadowBlur` 批量作用于矢量高光。
 */
export class GlowEffect {
  /** 通过回调绘制几何（例如 `ctx.arc` / `strokePolyline`）。 */
  static strokePath(
    ctx: CanvasRenderingContext2D,
    strokeStyle: string,
    lineWidth: number,
    blur: number,
    draw: (c: CanvasRenderingContext2D) => void,
  ): void {
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.shadowColor = strokeStyle;
    ctx.shadowBlur = blur;
    ctx.lineWidth = lineWidth;
    draw(ctx);
    ctx.restore();
  }

  static fillDisc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, blur: number): void {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.shadowColor = fill;
    ctx.shadowBlur = blur;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
