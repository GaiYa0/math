/**
 * 深色数学空间背景：流场 + 径向晕影 + 低频噪声栅格。
 */
export class BackgroundField {
  private phase = 0;

  advance(dt: number): void {
    this.phase += dt * 0.14;
  }

  render(ctx: CanvasRenderingContext2D, cssW: number, cssH: number): void {
    ctx.save();
    const g = ctx.createRadialGradient(
      cssW * 0.42 + Math.sin(this.phase) * cssW * 0.05,
      cssH * 0.38 + Math.cos(this.phase * 1.1) * cssH * 0.05,
      cssW * 0.05,
      cssW * 0.5,
      cssH * 0.55,
      Math.max(cssW, cssH) * 0.72,
    );
    g.addColorStop(0, '#142039');
    g.addColorStop(0.45, '#0a101f');
    g.addColorStop(1, '#05070e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.globalAlpha = 0.035;
    ctx.strokeStyle = '#61d8ff';
    ctx.lineWidth = 1;
    const wave = 56 + Math.sin(this.phase * 1.7) * 10;
    for (let y = 0; y < cssH; y += wave) {
      ctx.beginPath();
      for (let x = 0; x < cssW; x += 8) {
        const oy =
          Math.sin(x * 0.018 + this.phase * 4 + y * 0.004) * 6 +
          Math.cos(y * 0.009 + this.phase * 3) * 4;
        if (x === 0) ctx.moveTo(x, y + oy);
        else ctx.lineTo(x, y + oy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}
