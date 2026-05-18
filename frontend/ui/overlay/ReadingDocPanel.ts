/**
 * 左上角阅读入口：打开可缩放、可拖拽平移的文档叠加层（iframe → /reading/guide.html）。
 */
export class ReadingDocPanel {
  private readonly launcherWrap: HTMLElement;
  private overlay: HTMLElement | null = null;
  private scale = 1;
  private tx = 0;
  private ty = 0;
  private dragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private originTx = 0;
  private originTy = 0;

  private panelTx = 0;
  private panelTy = 0;
  private panelDragging = false;
  private panelDragSX = 0;
  private panelDragSY = 0;
  private panelOriginTx = 0;
  private panelOriginTy = 0;

  constructor(private readonly docUrl = '/reading/guide.html') {
    this.launcherWrap = document.createElement('div');
    this.launcherWrap.className = 'cs-doc-launcher-wrap cs-ui-safe-top';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cs-doc-launcher cs-panel-shell';
    btn.textContent = '阅读';
    btn.setAttribute('aria-label', '打开阅读文档，可在窗口内缩放与拖动');
    btn.addEventListener('click', () => this.toggle(true));
    this.launcherWrap.appendChild(btn);
  }

  mount(uiRoot: HTMLElement, overlayParent: HTMLElement): void {
    uiRoot.appendChild(this.launcherWrap);
    this.buildOverlay(overlayParent);
  }

  private buildOverlay(parent: HTMLElement): void {
    const root = document.createElement('div');
    root.className = 'cs-doc-reader';
    root.style.display = 'none';
    root.setAttribute('aria-hidden', 'true');

    const backdrop = document.createElement('button');
    backdrop.type = 'button';
    backdrop.className = 'cs-doc-reader__backdrop';
    backdrop.setAttribute('aria-label', '关闭阅读');
    backdrop.addEventListener('click', () => this.toggle(false));

    const panel = document.createElement('div');
    panel.className = 'cs-doc-reader__panel cs-panel-shell';
    panel.addEventListener('click', (e) => e.stopPropagation());

    const head = document.createElement('div');
    head.className = 'cs-doc-reader__head';

    const title = document.createElement('span');
    title.className = 'cs-type-caption';
    title.textContent = '拖动标题栏移动窗口 · 滚轮缩放文档 · 拖拽文档平移';

    const tools = document.createElement('div');
    tools.className = 'cs-doc-reader__tools';

    const zoomOut = document.createElement('button');
    zoomOut.type = 'button';
    zoomOut.className = 'cs-ui-btn cs-doc-reader__tool';
    zoomOut.textContent = '−';
    zoomOut.title = '缩小';
    zoomOut.addEventListener('click', () => this.applyZoom(-0.12));

    const zoomIn = document.createElement('button');
    zoomIn.type = 'button';
    zoomIn.className = 'cs-ui-btn cs-doc-reader__tool';
    zoomIn.textContent = '+';
    zoomIn.title = '放大';
    zoomIn.addEventListener('click', () => this.applyZoom(0.12));

    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'cs-ui-btn cs-doc-reader__tool';
    reset.textContent = '复位';
    reset.title = '重置缩放、文档位置与窗口位置';
    reset.addEventListener('click', () => this.resetTransform());

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'cs-ui-btn cs-doc-reader__tool';
    close.textContent = '关闭';
    close.addEventListener('click', () => this.toggle(false));

    tools.append(zoomOut, zoomIn, reset, close);
    head.append(title, tools);

    head.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('button')) return;
      this.panelDragging = true;
      head.setPointerCapture(e.pointerId);
      head.style.cursor = 'grabbing';
      this.panelDragSX = e.clientX;
      this.panelDragSY = e.clientY;
      this.panelOriginTx = this.panelTx;
      this.panelOriginTy = this.panelTy;
    });
    head.addEventListener('pointermove', (e) => {
      if (!this.panelDragging) return;
      this.panelTx = this.panelOriginTx + (e.clientX - this.panelDragSX);
      this.panelTy = this.panelOriginTy + (e.clientY - this.panelDragSY);
      this.paintPanel();
    });
    const endPanelDrag = (e: PointerEvent): void => {
      if (!this.panelDragging) return;
      this.panelDragging = false;
      head.style.cursor = '';
      try {
        head.releasePointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
    };
    head.addEventListener('pointerup', endPanelDrag);
    head.addEventListener('pointercancel', () => {
      if (!this.panelDragging) return;
      this.panelDragging = false;
      head.style.cursor = '';
    });

    const viewport = document.createElement('div');
    viewport.className = 'cs-doc-reader__viewport';

    const stage = document.createElement('div');
    stage.className = 'cs-doc-reader__stage';

    const iframe = document.createElement('iframe');
    iframe.className = 'cs-doc-reader__iframe';
    iframe.src = this.docUrl;
    iframe.title = '空间阅读指南';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';

    stage.appendChild(iframe);

    viewport.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.06 : 0.06;
        this.applyZoom(delta);
      },
      { passive: false },
    );

    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.dragging = true;
      stage.setPointerCapture(e.pointerId);
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.originTx = this.tx;
      this.originTy = this.ty;
      stage.classList.add('cs-doc-reader__stage--dragging');
    });
    stage.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.tx = this.originTx + (e.clientX - this.dragStartX);
      this.ty = this.originTy + (e.clientY - this.dragStartY);
      this.paintTransform(stage);
    });
    stage.addEventListener('pointerup', (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      try {
        stage.releasePointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
      stage.classList.remove('cs-doc-reader__stage--dragging');
    });
    stage.addEventListener('pointercancel', () => {
      this.dragging = false;
      stage.classList.remove('cs-doc-reader__stage--dragging');
    });

    viewport.appendChild(stage);
    panel.append(head, viewport);
    root.append(backdrop, panel);
    parent.appendChild(root);
    this.overlay = root;
    this.paintTransform(stage);
    this.paintPanel();
  }

  private paintTransform(stage: HTMLElement): void {
    stage.style.transform = `translate(${this.tx}px, ${this.ty}px) scale(${this.scale})`;
  }

  private getStage(): HTMLElement | null {
    return this.overlay?.querySelector('.cs-doc-reader__stage') ?? null;
  }

  private getPanel(): HTMLElement | null {
    return this.overlay?.querySelector('.cs-doc-reader__panel') ?? null;
  }

  private paintPanel(): void {
    const panel = this.getPanel();
    if (panel) panel.style.transform = `translate(${this.panelTx}px, ${this.panelTy}px)`;
  }

  private applyZoom(delta: number): void {
    const next = Math.min(2.25, Math.max(0.45, this.scale + delta));
    this.scale = next;
    const stage = this.getStage();
    if (stage) this.paintTransform(stage);
  }

  private resetTransform(): void {
    this.scale = 1;
    this.tx = 0;
    this.ty = 0;
    this.panelTx = 0;
    this.panelTy = 0;
    const stage = this.getStage();
    if (stage) this.paintTransform(stage);
    this.paintPanel();
  }

  private toggle(show: boolean): void {
    if (!this.overlay) return;
    this.overlay.style.display = show ? 'flex' : 'none';
    this.overlay.style.pointerEvents = show ? 'auto' : 'none';
    this.overlay.setAttribute('aria-hidden', show ? 'false' : 'true');
    if (!show) this.resetTransform();
  }
}
