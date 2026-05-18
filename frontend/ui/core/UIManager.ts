import type { EventBus } from '../../core/EventBus.js';
import type { StateManager } from '../../core/StateManager.js';
import type { RenderEngine } from '../../render/RenderEngine.js';
import type { WasmBridge } from '../../wasm/WasmBridge.js';
import type { SpaceKit } from '../../core/SpaceInteractionModule.js';
import { ThemeManager } from './ThemeManager.js';
import { LayoutManager } from './LayoutManager.js';
import { ResponsiveManager } from './ResponsiveManager.js';
import { HUD } from '../hud/HUD.js';
import { ControlDock } from '../controls/ControlDock.js';
import { MathSpaceNavigator } from '../navigation/SpaceNavigator.js';
import { IntroOverlay } from '../overlay/IntroOverlay.js';
import { GuideOverlay } from '../overlay/GuideOverlay.js';
import { TooltipSystem } from '../overlay/TooltipSystem.js';
import { Modal } from '../overlay/Modal.js';
import { ReadingDocPanel } from '../overlay/ReadingDocPanel.js';
import type { CurveTelemetrySnapshot, GraphHudSnapshot } from './types.js';
import type { AppStateSnapshot } from '../../state/AppState.js';

export class UIManager {
  readonly theme: ThemeManager;
  readonly layout: LayoutManager;
  readonly responsive: ResponsiveManager;
  readonly hud: HUD;
  readonly dock: ControlDock;
  readonly nav: MathSpaceNavigator;
  readonly tooltip: TooltipSystem;
  readonly modal: Modal;
  readonly reading: ReadingDocPanel;

  private readonly intro: IntroOverlay;
  private readonly guide: GuideOverlay;
  private readonly graphRibbon: HTMLElement;
  private off: Array<() => void> = [];

  constructor(
    private readonly appRoot: HTMLElement,
    private readonly state: StateManager,
    private readonly events: EventBus,
    render: RenderEngine,
    wasm: WasmBridge | null,
    spaceKit: SpaceKit,
  ) {
    void render;
    void wasm;
    this.theme = new ThemeManager(document.documentElement);
    this.layout = new LayoutManager(appRoot);
    this.responsive = new ResponsiveManager(appRoot, state);
    this.hud = new HUD(events, state);
    this.dock = new ControlDock(state, events, wasm, (x, y) => {
      this.events.emit('math:param-preview', { xTex: x, yTex: y });
    });
    this.nav = new MathSpaceNavigator(spaceKit);
    this.tooltip = new TooltipSystem();
    this.modal = new Modal();
    this.reading = new ReadingDocPanel();
    this.intro = new IntroOverlay(state);
    this.guide = new GuideOverlay(state);

    this.graphRibbon = document.createElement('div');
    this.graphRibbon.className = 'cs-graph-ribbon cs-panel-shell';
    this.graphRibbon.style.cssText =
      'position:absolute;left:18px;bottom:210px;max-width:min(320px,88vw);padding:10px 14px;font-size:var(--cs-text-sm);opacity:0;pointer-events:none;transition:opacity var(--cs-duration-mid) ease;';

    this.theme.syncReducedMotion(state.get().animation.reducedMotion);
  }

  mount(): void {
    const uiRoot = this.layout.uiRoot;
    const ov = this.layout.overlayRoot;
    if (!uiRoot || !ov) throw new Error('UIManager: ui/overlay mount missing');

    this.responsive.attach();
    this.hud.mountInto(uiRoot);
    this.reading.mount(uiRoot, ov);
    uiRoot.appendChild(this.dock.el);
    uiRoot.appendChild(this.graphRibbon);
    this.nav.mount(uiRoot);
    this.tooltip.mount(ov);
    this.modal.mount(ov);
    this.intro.mount(ov);
    this.guide.mount(ov);

    this.nav.refresh(
      this.state.get().currentSceneId,
      this.state.get().scroll.progress,
      UIManager.formatLearningCaption(this.state.get()),
    );
    this.dock.setScene(this.state.get().currentSceneId);

    this.off.push(
      this.events.on('scene:transition', ({ to }) => {
        this.dock.setScene(to);
      }),
      this.events.on('render:stats', (st) => {
        this.hud.debug.tick(st.fps);
      }),
      this.events.on('state:changed', ({ snapshot }) => {
        this.theme.syncReducedMotion(snapshot.animation.reducedMotion);
        this.guide.refresh();
        this.nav.refresh(
          snapshot.currentSceneId,
          snapshot.scroll.progress,
          UIManager.formatLearningCaption(snapshot),
        );
        this.hud.syncVisibility();
      }),
    );
  }

  feedCurveTelemetry(p: Partial<CurveTelemetrySnapshot>): void {
    this.hud.math.update(p);
    this.hud.inspector.update(p);
  }

  feedGraphHud(p: Partial<GraphHudSnapshot>): void {
    const n = p.nodeCount ?? 0;
    const e = p.edgeCount ?? 0;
    const lb = p.focusLabel ?? '';
    this.graphRibbon.textContent = `图谱 · 节点 ${n} · 边 ${e} · ${lb}`;
    this.graphRibbon.style.opacity = n > 0 ? '1' : '0';
  }

  reportParticles(n: number): void {
    this.hud.debug.particleCount = n;
    this.events.emit('perf:particles', { count: n });
  }

  /** 实验区 Tooltip：屏幕坐标。 */
  showMathTooltip(html: string, clientX: number, clientY: number): void {
    this.tooltip.show(html, clientX, clientY);
  }

  hideTooltip(): void {
    this.tooltip.hide();
  }

  dispose(): void {
    for (const u of this.off) u();
    this.off = [];
    this.responsive.dispose();
    this.nav.dispose();
    this.tooltip.dispose();
    this.modal.dispose();
  }

  private static formatLearningCaption(s: AppStateSnapshot): string {
    const l = s.learning;
    return `学习路径 ${(l.pathProgress01 * 100).toFixed(0)}% · 掌握 ${l.masteredCount} · 接触 ${l.studiedCount} · 探索 ${l.explorationScore} · 挑战层 ${l.challengeTier}`;
  }
}
