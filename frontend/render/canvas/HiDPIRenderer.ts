/** HiDPI 视图度量（逻辑 CSS 像素 + DPR）。 */
export interface CssViewportMetrics {
  readonly cssW: number;
  readonly cssH: number;
  readonly dpr: number;
}

/**
 * Retina / devicePixelRatio 缩放： backing-store 与 CSS 尺寸分离，`ctx` 始终在 CSS 空间绘制。
 */
export class HiDPIRenderer {
  private cssW = 1;
  private cssH = 1;
  private dpr = 1;

  measure(container: HTMLElement): CssViewportMetrics {
    const r = container.getBoundingClientRect();
    this.cssW = Math.max(1, r.width);
    this.cssH = Math.max(1, r.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.75);
    return this.metrics();
  }

  apply(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): void {
    const bw = Math.round(this.cssW * this.dpr);
    const bh = Math.round(this.cssH * this.dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    canvas.style.width = `${this.cssW}px`;
    canvas.style.height = `${this.cssH}px`;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }

  metrics(): CssViewportMetrics {
    return { cssW: this.cssW, cssH: this.cssH, dpr: this.dpr };
  }
}
