import type { LearningHudSnapshot } from '../../state/AppState.js';

/**
 * 学习路径 / 探索 / 挑战层级 —— 只读 HUD（sync transform GPU）。
 */
export class LearningProgressPanel {
  readonly el: HTMLElement;
  private readonly pathEl: HTMLElement;
  private readonly metaEl: HTMLElement;

  constructor() {
    const wrap = document.createElement('div');
    wrap.className = 'cs-hud-section cs-hud-learning';
    wrap.innerHTML = `
      <div class="cs-hud-section__head"><span class="cs-type-caption">学习空间</span></div>
      <div class="cs-hud-section__body cs-hud-learning__body">
        <div class="cs-type-mono-readout" data-path></div>
        <div class="cs-type-caption" style="margin-top:6px;opacity:0.82;" data-meta></div>
      </div>`;
    this.el = wrap;
    this.pathEl = wrap.querySelector('[data-path]')!;
    this.metaEl = wrap.querySelector('[data-meta]')!;
  }

  update(s: LearningHudSnapshot): void {
    const pct = (s.pathProgress01 * 100).toFixed(0);
    const next = s.nextPathNodeLabel ?? '—';
    this.pathEl.textContent = `路径 ${pct}% · 下一目标 · ${next}`;
    this.metaEl.textContent = `已解锁 ${(s.unlockedRatio * 100).toFixed(0)}% · 掌握 ${s.masteredCount} · 探索 ${s.explorationScore} · 挑战层 ${s.challengeTier}`;
  }
}
