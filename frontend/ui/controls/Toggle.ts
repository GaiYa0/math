/** 触控友好的切换开关。 */
export class Toggle {
  readonly el: HTMLElement;
  private readonly knob: HTMLElement;
  private _on = false;

  constructor(
    label: string,
    initial: boolean,
    private readonly onChange: (v: boolean) => void,
  ) {
    const wrap = document.createElement('label');
    wrap.className = 'cs-ui-toggle';
    wrap.innerHTML = `
      <span class="cs-type-caption">${label}</span>
      <button type="button" class="cs-ui-toggle__rail" data-rail aria-pressed="false">
        <span class="cs-ui-toggle__knob" data-knob></span>
      </button>`;
    this.el = wrap;
    this.knob = wrap.querySelector('[data-knob]')!;
    const rail = wrap.querySelector('[data-rail]')!;
    this._on = initial;
    this.paint();

    rail.addEventListener('click', () => {
      this._on = !this._on;
      this.paint();
      onChange(this._on);
    });
  }

  get on(): boolean {
    return this._on;
  }

  set on(v: boolean) {
    this._on = v;
    this.paint();
  }

  private paint(): void {
    const rail = this.el.querySelector('[data-rail]')!;
    rail.setAttribute('aria-pressed', this._on ? 'true' : 'false');
    this.knob.style.transform = this._on ? 'translate3d(18px, 0, 0)' : 'translate3d(0, 0, 0)';
    this.el.classList.toggle('cs-ui-toggle--on', this._on);
  }
}
