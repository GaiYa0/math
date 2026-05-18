import type { StateManager } from '../../core/StateManager.js';
import type { UiDensity } from '../../state/AppState.js';

/** 响应式密度：Tablet/Mobile 降级模糊与特效强度。 */
export class ResponsiveManager {
  private ro: ResizeObserver | null = null;
  private mqHover: MediaQueryList | null = null;

  constructor(
    private readonly root: HTMLElement,
    private readonly state: StateManager,
  ) {}

  attach(): void {
    const apply = () => this.evaluate();
    apply();
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => apply());
      this.ro.observe(this.root);
    } else {
      window.addEventListener('resize', apply);
    }
    this.mqHover = typeof matchMedia !== 'undefined' ? matchMedia('(hover: hover)') : null;
    this.mqHover?.addEventListener?.('change', apply);
  }

  dispose(): void {
    this.ro?.disconnect();
    this.ro = null;
  }

  private evaluate(): void {
    const w = this.root.clientWidth;
    let density: UiDensity = 'full';
    if (w < 720) density = 'compact';
    else if (w < 1100) density = 'full';

    document.documentElement.dataset.csBp = w < 720 ? 'sm' : w < 1100 ? 'md' : 'lg';
    document.documentElement.dataset.csDensity = density;

    this.state.patch((s) => {
      s.ui.density = density;
    });
  }
}
