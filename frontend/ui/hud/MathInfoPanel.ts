import type { CurveTelemetrySnapshot } from '../core/types.js';

/** κ / ρ / T / N 实时读数。 */
export class MathInfoPanel {
  readonly el: HTMLElement;
  private readonly kappaEl: HTMLElement;
  private readonly rhoEl: HTMLElement;
  private readonly tanEl: HTMLElement;
  private readonly norEl: HTMLElement;

  constructor() {
    const wrap = document.createElement('div');
    wrap.className = 'cs-hud-section cs-hud-math';
    wrap.innerHTML = `
      <div class="cs-hud-section__head"><span class="cs-type-caption">曲率读数</span></div>
      <div class="cs-hud-section__body cs-hud-math__grid">
        <div><span class="cs-type-caption">κ 均值</span><div class="cs-type-mono-readout" data-k></div></div>
        <div><span class="cs-type-caption">ρ 估计</span><div class="cs-type-mono-readout" data-r></div></div>
        <div><span class="cs-type-caption">切向 T</span><div class="cs-type-mono-readout" data-t></div></div>
        <div><span class="cs-type-caption">法向 N</span><div class="cs-type-mono-readout" data-n></div></div>
      </div>`;
    this.el = wrap;
    this.kappaEl = wrap.querySelector('[data-k]')!;
    this.rhoEl = wrap.querySelector('[data-r]')!;
    this.tanEl = wrap.querySelector('[data-t]')!;
    this.norEl = wrap.querySelector('[data-n]')!;
  }

  update(s: Partial<CurveTelemetrySnapshot>): void {
    if (s.meanKappa !== undefined) this.kappaEl.textContent = s.meanKappa.toExponential(3);
    if (s.rhoEstimate !== undefined) this.rhoEl.textContent = Number.isFinite(s.rhoEstimate) ? s.rhoEstimate.toFixed(2) : '∞';
    const ft = s.tangentPreview;
    const fn = s.normalPreview;
    this.tanEl.textContent = ft ? `${ft.x.toFixed(3)}, ${ft.y.toFixed(3)}` : '—';
    this.norEl.textContent = fn ? `${fn.x.toFixed(3)}, ${fn.y.toFixed(3)}` : '—';
  }

  setCollapsed(collapsed: boolean): void {
    this.el.style.opacity = collapsed ? '0.55' : '1';
  }
}
