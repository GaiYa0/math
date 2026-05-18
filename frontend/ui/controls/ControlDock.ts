import { ParameterPanel } from './ParameterPanel.js';
import { MathInput } from './MathInput.js';
import type { StateManager } from '../../core/StateManager.js';
import type { EventBus } from '../../core/EventBus.js';
import type { WasmBridge } from '../../wasm/WasmBridge.js';
import { WasmCurveDrivingKind } from '../../wasm/WasmTypes.js';
import { SCENE_IDS } from '../../scripts/config.js';

/** 底部参数坞：按 Scene 自动显隐；可收起以减少遮挡画布。 */
export class ControlDock {
  readonly el: HTMLElement;
  readonly params: ParameterPanel;
  readonly mathInput: MathInput;

  private readonly stackEl: HTMLElement;
  private readonly dockToggle: HTMLButtonElement;
  private readonly modeRow: HTMLElement;
  private readonly bezierModeBtn: HTMLButtonElement;
  private readonly discreteModeBtn: HTMLButtonElement;

  constructor(
    private readonly state: StateManager,
    events: EventBus,
    private readonly wasm: WasmBridge | null,
    private readonly onMathApply: (x: string, y: string) => void,
  ) {
    this.el = document.createElement('div');
    this.el.className = 'cs-layout-dock cs-ui-safe-bottom';

    const handle = document.createElement('div');
    handle.className = 'cs-layout-dock__handle cs-panel-shell cs-fx-glow-border';

    const title = document.createElement('span');
    title.className = 'cs-type-title cs-layout-dock__handle-title';
    title.textContent = '参数坞';

    this.dockToggle = document.createElement('button');
    this.dockToggle.type = 'button';
    this.dockToggle.className = 'cs-ui-btn cs-layout-dock__toggle';
    this.dockToggle.addEventListener('click', () => {
      this.state.patch((s) => {
        s.ui.paramDockExpanded = !s.ui.paramDockExpanded;
      });
    });

    handle.appendChild(title);
    handle.appendChild(this.dockToggle);

    this.params = new ParameterPanel(state, events);
    this.mathInput = new MathInput(
      (x, y) => this.onMathApply(x, y),
      () => {
        this.state.patch((s) => {
          s.ui.paramFormulaHint = '';
          s.ui.paramFormulaHintIsError = false;
        });
      },
    );

    this.modeRow = document.createElement('div');
    this.modeRow.className = 'cs-panel-shell cs-fx-glow-border';
    this.modeRow.style.cssText =
      'display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 14px;font-size:var(--cs-text-xs);';
    const modeLabel = document.createElement('span');
    modeLabel.className = 'cs-type-caption';
    modeLabel.textContent = '曲线驱动';
    this.bezierModeBtn = document.createElement('button');
    this.bezierModeBtn.type = 'button';
    this.bezierModeBtn.className = 'cs-ui-btn';
    this.bezierModeBtn.textContent = 'Bézier 控制点';
    this.discreteModeBtn = document.createElement('button');
    this.discreteModeBtn.type = 'button';
    this.discreteModeBtn.className = 'cs-ui-btn';
    this.discreteModeBtn.textContent = '参数方程离散';
    this.modeRow.append(modeLabel, this.bezierModeBtn, this.discreteModeBtn);

    const applyBezierMode = (): void => {
      if (!this.wasm) return;
      try {
        this.wasm.setCurveKind(WasmCurveDrivingKind.bezier);
        this.state.patch((s) => {
          s.ui.curveDrivingMode = 'bezier';
        });
      } catch (e) {
        console.warn('[ControlDock] setCurveKind bezier', e);
      }
    };
    const applyDiscreteBootstrap = (): void => {
      if (!this.wasm) return;
      try {
        this.wasm.setCurveSampleCount(this.state.get().curve.sampleCount);
        this.wasm.setCurveKind(WasmCurveDrivingKind.discreteHost);
        this.state.patch((s) => {
          s.ui.curveDrivingMode = 'discrete';
        });
      } catch (e) {
        console.warn('[ControlDock] setCurveKind discrete', e);
      }
    };
    this.bezierModeBtn.addEventListener('click', applyBezierMode);
    this.discreteModeBtn.addEventListener('click', applyDiscreteBootstrap);

    this.stackEl = document.createElement('div');
    this.stackEl.className = 'cs-layout-dock__stack';
    this.stackEl.style.display = 'flex';
    this.stackEl.style.flexDirection = 'column';
    this.stackEl.style.gap = 'var(--cs-space-3)';
    this.stackEl.appendChild(this.params.el);
    this.stackEl.appendChild(this.modeRow);
    this.stackEl.appendChild(this.mathInput.el);

    this.el.appendChild(handle);
    this.el.appendChild(this.stackEl);

    const syncDockUi = (expanded: boolean): void => {
      this.el.dataset.csDockCollapsed = expanded ? 'false' : 'true';
      this.dockToggle.textContent = expanded ? '收起面板' : '展开面板';
      this.dockToggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    };

    const syncModeChrome = (): void => {
      const m = this.state.get().ui.curveDrivingMode;
      this.bezierModeBtn.dataset.active = m === 'bezier' ? 'true' : 'false';
      this.discreteModeBtn.dataset.active = m === 'discrete' ? 'true' : 'false';
    };

    syncDockUi(state.get().ui.paramDockExpanded);
    syncModeChrome();
    this.mathInput.setFormulaHint(state.get().ui.paramFormulaHint, state.get().ui.paramFormulaHintIsError);

    events.on('state:changed', ({ snapshot }) => {
      syncDockUi(snapshot.ui.paramDockExpanded);
      syncModeChrome();
      this.mathInput.setFormulaHint(snapshot.ui.paramFormulaHint, snapshot.ui.paramFormulaHintIsError);
    });
  }

  setScene(sceneId: string | null): void {
    const experiment = sceneId === SCENE_IDS.experiment;
    const curvature = sceneId === SCENE_IDS.curvature;
    this.params.el.style.display = experiment || curvature ? '' : 'none';
    this.mathInput.el.style.display = experiment ? '' : 'none';
    this.modeRow.style.display = experiment ? 'flex' : 'none';
    this.el.style.opacity = experiment || curvature ? '1' : '0';
    this.el.style.pointerEvents = experiment || curvature ? 'auto' : 'none';
  }
}
