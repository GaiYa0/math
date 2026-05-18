import type { StateManager } from '../../core/StateManager.js';
import type { EventBus } from '../../core/EventBus.js';
import { Slider } from './Slider.js';
import { Toggle } from './Toggle.js';

/** 全局参数：采样密度 / 热力增益 / 动画速率 / HUD 展开。 */
export class ParameterPanel {
  readonly el: HTMLElement;
  private readonly sampleSlider: Slider;
  private readonly heatSlider: Slider;
  private readonly speedSlider: Slider;
  private readonly hudToggle: Toggle;

  constructor(
    private readonly state: StateManager,
    events: EventBus,
  ) {
    const wrap = document.createElement('div');
    wrap.className = 'cs-parameter-panel cs-panel-shell cs-fx-glow-border';
    wrap.innerHTML = `<header class="cs-panel-head"><span class="cs-type-title" style="font-size:var(--cs-text-sm);letter-spacing:0.12em;">参数轨道</span></header><div class="cs-panel-body cs-parameter-panel__body"></div>`;
    this.el = wrap;
    const body = wrap.querySelector('.cs-parameter-panel__body')!;
    const s0 = state.get();

    this.sampleSlider = new Slider('采样密度', 16, 512, 8, s0.curve.sampleCount, (v) => {
      this.state.patch((s) => {
        s.curve.sampleCount = Math.round(v);
      });
    });
    this.heatSlider = new Slider('热力增益', 0.4, 1.8, 0.05, s0.ui.heatIntensity, (v) => {
      this.state.patch((s) => {
        s.ui.heatIntensity = v;
      });
    });
    this.speedSlider = new Slider('动画速率 ×', 0.25, 2.5, 0.05, s0.animation.speed, (v) => {
      this.state.patch((s) => {
        s.animation.speed = v;
      });
    });
    this.hudToggle = new Toggle('展开数学 HUD', s0.ui.hudMathExpanded, (on) => {
      this.state.patch((s) => {
        s.ui.hudMathExpanded = on;
      });
    });

    body.appendChild(this.sampleSlider.el);
    body.appendChild(this.heatSlider.el);
    body.appendChild(this.speedSlider.el);
    body.appendChild(this.hudToggle.el);

    events.on('state:changed', ({ snapshot }) => {
      if (Math.abs(this.sampleSlider.value - snapshot.curve.sampleCount) > 1) {
        this.sampleSlider.value = snapshot.curve.sampleCount;
      }
      if (Math.abs(this.heatSlider.value - snapshot.ui.heatIntensity) > 0.03) {
        this.heatSlider.value = snapshot.ui.heatIntensity;
      }
      if (Math.abs(this.speedSlider.value - snapshot.animation.speed) > 0.03) {
        this.speedSlider.value = snapshot.animation.speed;
      }
      this.hudToggle.on = snapshot.ui.hudMathExpanded;
    });
  }
}
