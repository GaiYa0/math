import type { StateManager } from '../../core/StateManager.js';

/** 首次学习引导（分步文案）。 */
export class GuideOverlay {
  private readonly el: HTMLElement;
  private step = 0;
  private readonly steps = [
    '零基础请先点左上角「阅读」浏览各幕说明；☰ 菜单可随时跳转幕。',
    '使用滚轮垂直穿越数学幕 · 进度条指示叙事相位。',
    '左侧 HUD 实时显示 κ / Frenet · 可按 D 打开调试遥测。',
    '实验区底部 Dock 可调整采样密度与热力增益 · 公式预览走 KaTeX。',
    '「图谱」幕可缩放漫游概念星系；节点点击即登记探索进度。',
    '「学习」「试炼」幕串联叙事轨道与分层题库 · 进度本地持久化。',
  ];

  constructor(private readonly state: StateManager) {
    const root = document.createElement('div');
    root.className = 'cs-guide-overlay';
    root.innerHTML = `
      <div class="cs-guide-overlay__card cs-panel-shell">
        <div class="cs-type-caption" data-step-label></div>
        <p class="cs-type-body" data-step-body style="margin:12px 0 16px;"></p>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button type="button" class="cs-ui-btn" data-skip>跳过</button>
          <button type="button" class="cs-ui-btn cs-ui-btn--primary" data-next>下一步</button>
        </div>
      </div>`;
    this.el = root;
    root.querySelector('[data-skip]')!.addEventListener('click', () => this.finish());
    root.querySelector('[data-next]')!.addEventListener('click', () => this.advance());
  }

  mount(parent: HTMLElement): void {
    parent.appendChild(this.el);
    this.sync();
  }

  private sync(): void {
    const s = this.state.get();
    const show = s.ui.introDismissed && !s.ui.guideDone;
    this.el.style.display = show ? 'flex' : 'none';
    this.el.style.opacity = show ? '1' : '0';
    if (!show) return;
    const label = this.el.querySelector('[data-step-label]')!;
    const body = this.el.querySelector('[data-step-body]')!;
    label.textContent = `Guide ${this.step + 1}/${this.steps.length}`;
    body.textContent = this.steps[this.step] ?? '';
  }

  private advance(): void {
    this.step++;
    if (this.step >= this.steps.length) this.finish();
    else this.sync();
  }

  private finish(): void {
    this.state.patch((s) => {
      s.ui.guideDone = true;
    });
    this.el.style.display = 'none';
  }

  refresh(): void {
    this.sync();
  }
}
