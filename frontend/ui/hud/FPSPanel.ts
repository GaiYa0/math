import type { EventBus } from '../../core/EventBus.js';

/** FPS / 帧时间 / WASM tick EMA。 */
export class FPSPanel {
  readonly el: HTMLElement;
  private fps = '--';
  private frameMs = '--';
  private wasmMs = '--';
  private readonly fpsReadout: HTMLElement;
  private readonly frameReadout: HTMLElement;
  private readonly wasmReadout: HTMLElement;
  private wasmEma = 0;

  constructor(private readonly events: EventBus) {
    const wrap = document.createElement('div');
    wrap.className = 'cs-hud-section cs-hud-fps';
    wrap.innerHTML = `
      <div class="cs-hud-section__head"><span class="cs-type-caption">遥测</span></div>
      <div class="cs-hud-section__body cs-hud-fps__grid">
        <div><span class="cs-type-caption">帧率 FPS</span><div class="cs-type-mono-readout" data-readout="fps"></div></div>
        <div><span class="cs-type-caption">帧耗时 (ms)</span><div class="cs-type-mono-readout" data-readout="frame"></div></div>
        <div><span class="cs-type-caption">WASM (ms)</span><div class="cs-type-mono-readout" data-readout="wasm"></div></div>
      </div>`;
    this.el = wrap;
    this.fpsReadout = wrap.querySelector('[data-readout="fps"]')!;
    this.frameReadout = wrap.querySelector('[data-readout="frame"]')!;
    this.wasmReadout = wrap.querySelector('[data-readout="wasm"]')!;
  }

  attach(): void {
    this.events.on('render:stats', ({ fps, frameMs }) => {
      this.fps = fps.toFixed(0);
      this.frameMs = frameMs.toFixed(2);
      this.flush();
    });
    this.events.on('perf:wasm', ({ ms }) => {
      this.wasmEma = this.wasmEma === 0 ? ms : this.wasmEma * 0.88 + ms * 0.12;
      this.wasmMs = this.wasmEma.toFixed(3);
      this.flush();
    });
  }

  private flush(): void {
    this.fpsReadout.textContent = this.fps;
    this.frameReadout.textContent = this.frameMs;
    this.wasmReadout.textContent = this.wasmMs;
  }
}
