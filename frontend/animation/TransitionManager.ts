import { SpringScalar } from './MotionController.js';

/**
 * 场景切换高光脉冲 —— 用 overlay opacity spring，优先 GPU opacity。
 */
export class TransitionManager {
  private readonly intensity = new SpringScalar(56, 14);
  private overlay: HTMLElement | null = null;

  mount(host: HTMLElement): void {
    if (this.overlay) return;
    const el = document.createElement('div');
    el.className = 'cs-transition-overlay';
    el.style.cssText =
      'pointer-events:none;position:absolute;inset:0;background:rgba(12,18,32,0);opacity:0;z-index:35;transition:opacity 80ms linear;';
    host.appendChild(el);
    this.overlay = el;
  }

  pulse(strength = 0.38): void {
    if (!this.overlay) return;
    this.intensity.target = strength;
    this.overlay.style.opacity = String(Math.min(0.85, strength));
  }

  tick(dt: number): void {
    this.intensity.target = 0;
    this.intensity.tick(dt);
    if (this.overlay) {
      const o = Math.max(0, this.intensity.x);
      this.overlay.style.opacity = String(o * 0.55);
    }
  }

  dispose(host: HTMLElement): void {
    if (this.overlay?.parentElement === host) {
      host.removeChild(this.overlay);
    }
    this.overlay = null;
  }
}
