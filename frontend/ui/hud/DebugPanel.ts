/** Debug：memory / draw calls估计 / 粒子数 */
export class DebugPanel {
  readonly el: HTMLElement;
  private readonly memEl: HTMLElement;
  private readonly drawEl: HTMLElement;
  private readonly particleEl: HTMLElement;
  particleCount = 0;

  constructor() {
    const wrap = document.createElement('div');
    wrap.className = 'cs-hud-section cs-hud-debug';
    wrap.innerHTML = `
      <div class="cs-hud-section__head"><span class="cs-type-caption">调试</span></div>
      <div class="cs-hud-section__body cs-type-mono-readout cs-hud-debug__grid">
        <div><span class="cs-type-caption">堆内存 (MB)</span><div data-mem></div></div>
        <div><span class="cs-type-caption">估算绘制/帧</span><div data-draw></div></div>
        <div><span class="cs-type-caption">粒子数</span><div data-par></div></div>
      </div>`;
    this.el = wrap;
    this.memEl = wrap.querySelector('[data-mem]')!;
    this.drawEl = wrap.querySelector('[data-draw]')!;
    this.particleEl = wrap.querySelector('[data-par]')!;
  }

  tick(fps: number): void {
    const perf = performance as Performance & { memory?: { usedJSHeapSize: number } };
    const mem = perf.memory?.usedJSHeapSize;
    this.memEl.textContent = mem ? (mem / (1024 * 1024)).toFixed(1) : '无';
    const layers = 5;
    const df = Math.round((Number.isFinite(fps) ? fps : 60) * layers);
    this.drawEl.textContent = String(df);
    this.particleEl.textContent = String(this.particleCount);
  }
}
