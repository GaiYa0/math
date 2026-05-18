/** 顶层进度叙事条（全局虚拟滚动进度）。 */
export class ProgressIndicator {
  readonly el: HTMLElement;
  private readonly fill: HTMLElement;
  private readonly title: HTMLElement;
  private readonly learnCap: HTMLElement;

  constructor() {
    const root = document.createElement('div');
    root.className = 'cs-progress-indicator';
    const bar = document.createElement('div');
    bar.className = 'cs-progress-indicator__track';
    const fill = document.createElement('div');
    fill.className = 'cs-progress-indicator__fill';
    bar.appendChild(fill);
    const title = document.createElement('div');
    title.className = 'cs-progress-indicator__caption cs-type-caption';
    const learn = document.createElement('div');
    learn.className = 'cs-progress-indicator__learn cs-type-caption';
    learn.style.cssText = 'opacity:0.72;font-size:0.72rem;margin-top:4px;';
    learn.style.display = 'none';
    root.appendChild(bar);
    root.appendChild(title);
    root.appendChild(learn);
    this.el = root;
    this.fill = fill;
    this.title = title;
    this.learnCap = learn;
  }

  update(progress01: number, caption: string, learningCaption?: string): void {
    const u = Math.min(1, Math.max(0, progress01));
    this.fill.style.transform = `scaleX(${u})`;
    this.title.textContent = caption;
    if (learningCaption !== undefined && learningCaption.length > 0) {
      this.learnCap.style.display = 'block';
      this.learnCap.textContent = learningCaption;
    } else {
      this.learnCap.style.display = 'none';
    }
  }
}
