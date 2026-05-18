/**
 * 轨迹衰减：固定环形缓冲 + 单次路径渐变透明度近似。
 */
export class TrailEffect {
  private readonly cap: number;
  private readonly xy: Float64Array;
  private head = 0;
  private len = 0;

  constructor(maxPoints = 240) {
    this.cap = maxPoints;
    this.xy = new Float64Array(maxPoints * 2);
  }

  reset(): void {
    this.head = 0;
    this.len = 0;
  }

  push(x: number, y: number): void {
    const idx = this.head % this.cap;
    this.xy[idx * 2] = x;
    this.xy[idx * 2 + 1] = y;
    this.head++;
    if (this.len < this.cap) this.len++;
  }

  render(ctx: CanvasRenderingContext2D, strokeStyle: string, lineWidth: number): void {
    if (this.len < 2) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = strokeStyle;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    const start = this.head >= this.len ? this.head - this.len : 0;
    const first = start % this.cap;
    ctx.moveTo(this.xy[first * 2]!, this.xy[first * 2 + 1]!);
    for (let k = 1; k < this.len; k++) {
      const i = (first + k) % this.cap;
      ctx.lineTo(this.xy[i * 2]!, this.xy[i * 2 + 1]!);
    }
    ctx.stroke();
    ctx.restore();
  }
}
