/** 数学风格滑轨：指针拖动 + 平滑数值反馈（transform GPU）。 */
export class Slider {
  readonly el: HTMLElement;
  private readonly track: HTMLElement;
  private readonly fill: HTMLElement;
  private readonly valEl: HTMLElement;
  private _value = 0;
  private dragging = false;

  constructor(
    label: string,
    readonly min: number,
    readonly max: number,
    step: number,
    initial: number,
    private readonly onCommit: (v: number) => void,
  ) {
    void step;
    const wrap = document.createElement('div');
    wrap.className = 'cs-ui-slider';
    wrap.innerHTML = `
      <div class="cs-ui-slider__head">
        <span class="cs-type-caption">${label}</span>
        <span class="cs-type-mono-readout" data-val></span>
      </div>
      <div class="cs-ui-slider__track" data-track>
        <div class="cs-ui-slider__fill" data-fill></div>
      </div>`;
    this.el = wrap;
    this.track = wrap.querySelector('[data-track]')!;
    this.fill = wrap.querySelector('[data-fill]')!;
    this.valEl = wrap.querySelector('[data-val]')!;
    this._value = initial;
    this.redraw();

    this.track.addEventListener('pointerdown', (ev) => {
      this.dragging = true;
      this.track.setPointerCapture(ev.pointerId);
      this.pick(ev);
    });
    this.track.addEventListener('pointermove', (ev) => {
      if (!this.dragging) return;
      this.pick(ev);
    });
    const end = (ev: PointerEvent) => {
      if (!this.dragging) return;
      this.dragging = false;
      try {
        this.track.releasePointerCapture(ev.pointerId);
      } catch {
        /* noop */
      }
      this.onCommit(this._value);
    };
    this.track.addEventListener('pointerup', end);
    this.track.addEventListener('pointercancel', end);
  }

  get value(): number {
    return this._value;
  }

  set value(v: number) {
    this._value = Math.min(this.max, Math.max(this.min, v));
    this.redraw();
  }

  private pick(ev: PointerEvent): void {
    const r = this.track.getBoundingClientRect();
    const u = Math.min(1, Math.max(0, (ev.clientX - r.left) / Math.max(1, r.width)));
    this.value = this.min + u * (this.max - this.min);
    this.onCommit(this._value);
  }

  private redraw(): void {
    const u = (this._value - this.min) / Math.max(1e-9, this.max - this.min);
    this.fill.style.transform = `scaleX(${u})`;
    this.valEl.textContent = this._value.toFixed(this.max <= 2 ? 2 : 0);
  }
}
