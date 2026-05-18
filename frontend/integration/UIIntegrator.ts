import type { UiDensity } from '../state/AppState.js';

/** UI 密度 / 主题令牌与 DOM 根同步。 */
export class UIIntegrator {
  static applyDensity(root: HTMLElement | Document | null, density: UiDensity): void {
    const el = root instanceof Document ? root.documentElement : root;
    if (!el) return;
    el.dataset.csDensity = density;
  }

  static syncReducedMotion(root: HTMLElement | Document | null, reduced: boolean): void {
    const el = root instanceof Document ? root.documentElement : root;
    if (!el) return;
    el.dataset.csReducedMotion = reduced ? '1' : '0';
  }
}
