import katex from 'katex';
import 'katex/dist/katex.min.css';
import type { StateManager } from '../../core/StateManager.js';

/** 开场：公式浮现 + 空间展开（GPU opacity/transform）。 */
export class IntroOverlay {
  private readonly el: HTMLElement;

  constructor(private readonly state: StateManager) {
    const root = document.createElement('div');
    root.className = 'cs-intro-overlay cs-transition-opacity';
    root.innerHTML = `
      <div class="cs-intro-overlay__panel cs-panel-shell cs-fx-scanline-subtle">
        <div class="cs-type-caption" style="margin-bottom:12px;">Welcome · Phase Ω</div>
        <h2 class="cs-type-display" style="margin-bottom:16px;">曲率空间就绪</h2>
        <div class="cs-katex-block" data-katex-intro></div>
        <p class="cs-type-body" style="margin-top:16px;opacity:0.82;">
          滚动以穿越叙事幕 · HUD 显示实时几何通道 · 实验区可改写参数方程预览。
          左上角「阅读」打开完整导读文档。
        </p>
        <button type="button" class="cs-ui-btn cs-ui-btn--primary" data-enter>进入空间</button>
      </div>`;
    this.el = root;
    const kx = root.querySelector('[data-katex-intro]') as HTMLElement;
    try {
      katex.render(String.raw`\kappa_g = \left\|\frac{d\mathbf{T}}{ds}\right\|`, kx, {
        displayMode: true,
        throwOnError: false,
      });
    } catch {
      kx.textContent = 'κ';
    }
    root.querySelector('[data-enter]')!.addEventListener('click', () => {
      this.state.patch((s) => {
        s.ui.introDismissed = true;
      });
      this.hide();
    });
  }

  mount(parent: HTMLElement): void {
    parent.appendChild(this.el);
    const dismissed = this.state.get().ui.introDismissed;
    this.el.style.opacity = dismissed ? '0' : '1';
    this.el.style.pointerEvents = dismissed ? 'none' : 'auto';
    if (!dismissed) {
      requestAnimationFrame(() => {
        this.el.style.opacity = '1';
      });
    } else {
      this.el.style.display = 'none';
    }
  }

  private hide(): void {
    this.el.style.opacity = '0';
    this.el.style.pointerEvents = 'none';
    window.setTimeout(() => {
      this.el.style.display = 'none';
    }, 420);
  }
}
