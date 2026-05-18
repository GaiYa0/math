/**
 * CSS 像素 ↔ 物理像素映射（Retina / DPR 自适应）。
 */
export class Viewport {
  private cssW = 1;
  private cssH = 1;
  private dpr = 1;

  measure(container: HTMLElement): void {
    const r = container.getBoundingClientRect();
    this.cssW = Math.max(1, r.width);
    this.cssH = Math.max(1, r.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  }

  applyToCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): void {
    const bw = Math.round(this.cssW * this.dpr);
    const bh = Math.round(this.cssH * this.dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    canvas.style.width = `${this.cssW}px`;
    canvas.style.height = `${this.cssH}px`;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  metrics(): { cssW: number; cssH: number; dpr: number } {
    return { cssW: this.cssW, cssH: this.cssH, dpr: this.dpr };
  }
}
