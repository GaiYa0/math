import type { EventBus } from '../../core/EventBus.js';
import type { StateManager } from '../../core/StateManager.js';
import type { AppStateSnapshot } from '../../state/AppState.js';
import { FPSPanel } from './FPSPanel.js';
import { MathInfoPanel } from './MathInfoPanel.js';
import { CurveInspector } from './CurveInspector.js';
import { DebugPanel } from './DebugPanel.js';
import { LearningProgressPanel } from './LearningProgressPanel.js';

/** 左侧数学 HUD：单一可折叠面板。 */
export class HUD {
  readonly fps: FPSPanel;
  readonly math: MathInfoPanel;
  readonly inspector: CurveInspector;
  readonly debug: DebugPanel;
  readonly learning: LearningProgressPanel;
  readonly mount: HTMLElement;
  private readonly unifiedRoot: HTMLElement;
  private readonly unifiedBody: HTMLElement;
  private readonly leftHudToggleBtn: HTMLButtonElement;
  private lastFps = 60;

  constructor(
    events: EventBus,
    private readonly state: StateManager,
  ) {
    this.mount = document.createElement('div');
    this.mount.className = 'cs-layout-hud-rail cs-ui-safe-top';

    this.unifiedRoot = document.createElement('div');
    this.unifiedRoot.className = 'cs-hud-unified cs-panel-shell cs-fx-glow-border';

    const handle = document.createElement('div');
    handle.className = 'cs-hud-unified__handle';

    const row1 = document.createElement('div');
    row1.className = 'cs-hud-unified__handle-row';
    const title = document.createElement('span');
    title.className = 'cs-type-title cs-hud-unified__title';
    title.textContent = '数学 HUD';
    this.leftHudToggleBtn = document.createElement('button');
    this.leftHudToggleBtn.type = 'button';
    this.leftHudToggleBtn.className = 'cs-ui-btn cs-hud-unified__collapse-btn';
    this.leftHudToggleBtn.addEventListener('click', () => {
      this.state.patch((s) => {
        s.ui.leftHudExpanded = !s.ui.leftHudExpanded;
      });
    });
    row1.appendChild(title);
    row1.appendChild(this.leftHudToggleBtn);

    handle.appendChild(row1);

    this.unifiedBody = document.createElement('div');
    this.unifiedBody.className = 'cs-hud-unified__body';

    this.fps = new FPSPanel(events);
    this.math = new MathInfoPanel();
    this.inspector = new CurveInspector();
    this.debug = new DebugPanel();
    this.learning = new LearningProgressPanel();
    this.fps.attach();

    this.unifiedBody.appendChild(this.fps.el);
    this.unifiedBody.appendChild(this.math.el);
    this.unifiedBody.appendChild(this.inspector.el);
    this.unifiedBody.appendChild(this.learning.el);
    this.unifiedBody.appendChild(this.debug.el);

    this.unifiedRoot.appendChild(handle);
    this.unifiedRoot.appendChild(this.unifiedBody);

    const syncLeftHudShell = (): void => {
      const expanded = this.state.get().ui.leftHudExpanded;
      this.unifiedRoot.dataset.csLeftHudCollapsed = expanded ? 'false' : 'true';
      this.leftHudToggleBtn.textContent = expanded ? '收起面板' : '展开面板';
      this.leftHudToggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    };

    syncLeftHudShell();

    events.on('render:stats', ({ fps }) => {
      this.lastFps = fps;
    });
    events.on('state:changed', ({ snapshot }) => {
      syncLeftHudShell();
      this.syncVisibility();
      this.syncLearning(snapshot);
    });
  }

  mountInto(parent: HTMLElement): void {
    parent.appendChild(this.mount);
    this.mount.appendChild(this.unifiedRoot);
    this.syncVisibility();
    this.syncLearning(this.state.get());
  }

  syncVisibility(): void {
    const snap = this.state.get();
    const dbg = snap.ui.showDebugOverlay;
    this.debug.el.style.display = dbg ? '' : 'none';
    this.math.setCollapsed(!snap.ui.hudMathExpanded && snap.ui.density === 'compact');
  }

  syncLearning(snapshot: AppStateSnapshot): void {
    this.learning.update(snapshot.learning);
  }

  frameTick(): void {
    this.debug.tick(this.lastFps);
  }
}
