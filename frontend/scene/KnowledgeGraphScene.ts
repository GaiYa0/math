import { BaseScene, type SceneHostContext } from './BaseScene.js';
import { HOST_IDS } from '../scripts/config.js';

/** 空间化知识图谱：力导向布局 + 相机漫游 + 批量 Canvas 渲染（无 DOM 节点堆叠）。 */
export class KnowledgeGraphScene extends BaseScene {
  private lastDt = 1 / 60;
  private detachPointer: (() => void) | null = null;
  private hud: HTMLElement | null = null;

  constructor(host: SceneHostContext) {
    super(host);
  }

  override init(): void {}

  override onEnter(): void {
    this.host.render.configurePointerTargets({ graph: true, interaction: false });
    const canvas = this.host.render.layer('graph').canvas;
    const L = this.host.learning;
    const pf = L.graphState.pendingFocusNodeId;
    if (pf) {
      const node = L.graph.getNode(pf);
      if (node) {
        L.graphState.activeNodeId = pf;
        L.graphState.hoverNodeId = pf;
      }
    }
    L.graphState.pendingFocusNodeId = null;

    this.detachPointer = L.interaction.attachCanvas(
      canvas,
      L.graphState,
      L.renderer.camera,
      L.graph.nodes,
      () => this.host.render.metrics().cssW,
      () => this.host.render.metrics().cssH,
      (id) => {
        if (id) {
          L.progress.study(id);
          const n = L.graph.getNode(id);
          if (n?.progressState === 'available' || n?.progressState === 'in_progress') {
            /* 浏览即计入探索；掌握留给测验幕 */
          }
        }
      },
      () => this.host.state.get().animation.reducedMotion,
    );
  }

  override update(dt: number): void {
    this.lastDt = dt;
    const gt = this.host.state.get().animation.globalTime;
    this.host.learning.tickGraphLayout(dt, gt);

    const L = this.host.learning;
    const activeId = L.graphState.activeNodeId;
    const focus = activeId ? L.graph.getNode(activeId)?.title ?? activeId : '漫游 · 知识星系';
    const c = L.progress.snapshotCounts(L.graph);
    this.host.ui.feedGraphHud({
      nodeCount: c.total,
      edgeCount: L.graph.edges.length,
      focusLabel: focus,
    });
  }

  override render(alpha: number): void {
    void alpha;
    const ctx = this.host.render.layer('graph').ctx;
    const m = this.host.render.metrics();
    const gt = this.host.state.get().animation.globalTime;
    const L = this.host.learning;
    L.renderer.render(ctx, L.graph, L.graphState, m.cssW, m.cssH, gt, this.lastDt);
    this.syncHud(this.host.state.get().scroll.segmentLocal);
  }

  private syncHud(segmentLocal: number): void {
    const root = document.getElementById(HOST_IDS.sceneRoot);
    if (!root) return;
    if (!this.hud) {
      const el = document.createElement('div');
      el.className = 'cs-graph-hud cs-type-body';
      el.style.cssText =
        'position:absolute;left:8%;bottom:14%;pointer-events:none;opacity:0;transform:translateY(12px);transition:opacity 420ms ease, transform 620ms cubic-bezier(0.22,1,0.36,1);max-width:min(420px,88vw);';
      el.textContent = '∮ κ ds  ·  Gauss–Bonnet  ·  滚轮缩放 · 拖拽平移';
      root.appendChild(el);
      this.hud = el;
    }
    const o = 0.28 + segmentLocal * 0.62;
    this.hud.style.opacity = String(o);
    this.hud.style.transform = `translateY(${14 - segmentLocal * 14}px)`;
  }

  override onExit(): void {
    this.detachPointer?.();
    this.detachPointer = null;
    this.host.ui.feedGraphHud({ nodeCount: 0, edgeCount: 0, focusLabel: '' });
    this.hud?.remove();
    this.hud = null;
  }
}
