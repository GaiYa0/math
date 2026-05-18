/** 通用模态容器（焦点陷阱极简版）。 */
export class Modal {
  private readonly backdrop: HTMLElement;
  private readonly panel: HTMLElement;

  constructor() {
    const root = document.createElement('div');
    root.className = 'cs-modal';
    root.style.cssText =
      'position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(4,8,16,0.62);z-index:var(--cs-z-modal);backdrop-filter:blur(var(--cs-blur-sm));';
    const panel = document.createElement('div');
    panel.className = 'cs-panel-shell cs-modal__panel';
    panel.style.cssText = 'width:min(480px,92vw);max-height:80vh;overflow:auto;';
    root.appendChild(panel);
    root.addEventListener('click', (ev) => {
      if (ev.target === root) this.close();
    });
    this.backdrop = root;
    this.panel = panel;
  }

  mount(parent: HTMLElement): void {
    parent.appendChild(this.backdrop);
  }

  open(inner: HTMLElement): void {
    this.panel.innerHTML = '';
    this.panel.appendChild(inner);
    this.backdrop.style.display = 'flex';
  }

  close(): void {
    this.backdrop.style.display = 'none';
  }

  dispose(): void {
    this.backdrop.remove();
  }
}
