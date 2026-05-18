/**
 * Canvas 文本标签对象池槽位（避免每帧 `fillText` 字符串装箱）。
 */
export class MathLabel {
  x = 0;
  y = 0;
  /** 预分配缓冲由宿主写入 ASCII / 少量 Unicode。 */
  readonly textBuf = new Uint32Array(64);
  len = 0;

  setText(s: string): void {
    this.len = Math.min(this.textBuf.length, s.length);
    for (let i = 0; i < this.len; i++) {
      this.textBuf[i] = s.charCodeAt(i)!;
    }
  }

  text(): string {
    let out = '';
    for (let i = 0; i < this.len; i++) {
      out += String.fromCharCode(this.textBuf[i]!);
    }
    return out;
  }

  render(
    ctx: CanvasRenderingContext2D,
    style: { fill: string; font: string },
  ): void {
    if (this.len === 0) return;
    ctx.save();
    ctx.font = style.font;
    ctx.fillStyle = style.fill;
    ctx.fillText(this.text(), this.x, this.y);
    ctx.restore();
  }
}
