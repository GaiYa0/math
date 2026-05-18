/**
 * 2D 渲染助手（逻辑坐标系 = CSS 像素；缩放由 HiDPIRenderer 写入 transform）。
 */
export class Renderer2D {
  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly metrics: () => Readonly<{ cssW: number; cssH: number }>,
  ) {}

  clearTransparent(): void {
    const { cssW, cssH } = this.metrics();
    this.ctx.clearRect(0, 0, cssW, cssH);
  }

  fillSolid(color: string): void {
    const { cssW, cssH } = this.metrics();
    this.ctx.save();
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, cssW, cssH);
    this.ctx.restore();
  }

  strokePolyline(xy: Float64Array, strokeStyle: string, lineWidth = 1.5): void {
    if (xy.length < 4) return;
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.moveTo(xy[0]!, xy[1]!);
    for (let i = 2; i < xy.length; i += 2) {
      this.ctx.lineTo(xy[i]!, xy[i + 1]!);
    }
    this.ctx.strokeStyle = strokeStyle;
    this.ctx.lineWidth = lineWidth;
    this.ctx.stroke();
    this.ctx.restore();
  }

  fillCircle(x: number, y: number, r: number, fillStyle: string): void {
    this.ctx.save();
    this.ctx.fillStyle = fillStyle;
    this.ctx.beginPath();
    this.ctx.arc(x, y, r, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();
  }

  drawArrow(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    strokeStyle: string,
    lineWidth = 2,
  ): void {
    this.ctx.save();
    this.ctx.strokeStyle = strokeStyle;
    this.ctx.lineWidth = lineWidth;
    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.stroke();
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const h = 10;
    const a = Math.PI / 7;
    this.ctx.beginPath();
    this.ctx.moveTo(x2, y2);
    this.ctx.lineTo(x2 - h * Math.cos(ang - a), y2 - h * Math.sin(ang - a));
    this.ctx.moveTo(x2, y2);
    this.ctx.lineTo(x2 - h * Math.cos(ang + a), y2 - h * Math.sin(ang + a));
    this.ctx.stroke();
    this.ctx.restore();
  }
}
