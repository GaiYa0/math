/** 数学对象 Hover 提示（transform + rAF 节流）。 */
export class TooltipSystem {
  private readonly el: HTMLElement;
  private raf = 0;
  private visible = false;

  constructor() {
    const t = document.createElement('div');
    t.className = 'cs-tooltip cs-panel-shell';
    t.style.cssText =
      'position:absolute;left:0;top:0;padding:8px 12px;font-size:var(--cs-text-sm);pointer-events:none;opacity:0;transform:translate3d(0,0,0) scale(0.98);transition:opacity var(--cs-duration-fast) ease;z-index:var(--cs-z-tooltip);max-width:280px;';
    this.el = t;
  }

  mount(parent: HTMLElement): void {
    parent.appendChild(this.el);
  }

  show(html: string, clientX: number, clientY: number): void {
    this.visible = true;
    this.el.innerHTML = html;
    this.schedule(clientX + 14, clientY + 14);
  }

  hide(): void {
    this.visible = false;
    this.el.style.opacity = '0';
  }

  private schedule(x: number, y: number): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      if (!this.visible) return;
      this.el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1)`;
      this.el.style.opacity = '1';
    });
  }

  dispose(): void {
    this.el.remove();
  }
}
