import type { CurveTelemetrySnapshot } from '../core/types.js';

/** 控制点 / revision / 采样密度摘要。 */
export class CurveInspector {
  readonly el: HTMLElement;
  private readonly body: HTMLElement;

  constructor() {
    const wrap = document.createElement('div');
    wrap.className = 'cs-hud-section cs-hud-inspector';
    wrap.innerHTML = `
      <div class="cs-hud-section__head"><span class="cs-type-caption">曲线检视</span></div>
      <div class="cs-hud-section__body cs-type-mono-readout cs-hud-inspector__body" data-inspector></div>`;
    this.el = wrap;
    this.body = wrap.querySelector('[data-inspector]')!;
  }

  update(s: Partial<CurveTelemetrySnapshot>): void {
    const lines: string[] = [];
    lines.push(`采样: ${s.sampleCount ?? '—'}`);
    lines.push(`修订: ${s.revisionLabel ?? '—'}`);
    lines.push(`κ 峰值: ${s.maxKappa !== undefined ? s.maxKappa.toExponential(2) : '—'}`);
    const c = s.controlFlatWorld;
    if (c && c.length >= 8) {
      lines.push('控制点(世界):');
      for (let i = 0; i < 4; i++) {
        lines.push(`  P${i}: ${c[i * 2]!.toFixed(3)}, ${c[i * 2 + 1]!.toFixed(3)}`);
      }
    }
    this.body.textContent = lines.join('\n');
  }
}
