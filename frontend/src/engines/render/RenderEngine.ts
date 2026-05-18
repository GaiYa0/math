import type { CoreEngine, EngineModule } from '@/core/CoreEngine';
import type { AppState } from '@/state/types';
import { DirtyFlag } from '@/engines/render/dirtyFlags';
import { paintBackground } from '@/engines/render/passes/BackgroundPass';
import { paintCurveAndFrenet } from '@/engines/render/passes/CurvePass';
import { paintInteractionOverlay } from '@/engines/render/passes/InteractionOverlayPass';
import type { CameraProjection } from '@/math/worldProjection';

export class RenderEngine implements EngineModule {
  readonly id = 'render';

  private unsub: (() => void) | null = null;
  private proj: CameraProjection = { cssWidth: 1, cssHeight: 1, dpr: 1 };

  constructor(
    private canvasBg: HTMLCanvasElement,
    private canvasMath: HTMLCanvasElement,
    private canvasIx: HTMLCanvasElement,
  ) {}

  onAttach(core: CoreEngine): void {
    this.unsub = core.subscribe(() => {
      /* reactive hook reserved — painting occurs in onFrame */
    });
    const resize = () => this.resizeAll(core.getState());
    resize();
    window.addEventListener('resize', resize);
    this.detachResize = () => window.removeEventListener('resize', resize);
  }

  private detachResize: (() => void) | null = null;

  onDetach(): void {
    this.unsub?.();
    this.detachResize?.();
  }

  onFrame(core: CoreEngine, _dt: number): void {
    const state = core.getState();
    const dirty = state.renderDirty;
    if (!dirty) return;

    const ctxBg = this.canvasBg.getContext('2d');
    const ctxMath = this.canvasMath.getContext('2d');
    const ctxIx = this.canvasIx.getContext('2d');
    if (!ctxBg || !ctxMath || !ctxIx) return;

    if (dirty & DirtyFlag.Background) {
      paintBackground(ctxBg, state);
    }
    if (dirty & (DirtyFlag.Curve | DirtyFlag.Frenet | DirtyFlag.Background)) {
      ctxMath.clearRect(0, 0, this.canvasMath.width, this.canvasMath.height);
      paintCurveAndFrenet(ctxMath, state);
    }
    if (
      dirty &
      (DirtyFlag.InteractionOverlay | DirtyFlag.Curve | DirtyFlag.Frenet | DirtyFlag.UI)
    ) {
      paintInteractionOverlay(ctxIx, state, this.proj);
    }

    core.dispatch({ type: 'render/clearDirty', bits: dirty });

    this.syncKnowledgeOverlay(state);
  }

  resizeAll(state: AppState): void {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    [this.canvasBg, this.canvasMath, this.canvasIx].forEach((cv) => {
      const rect = cv.parentElement?.getBoundingClientRect();
      const cssW = rect?.width ?? window.innerWidth;
      const cssH = rect?.height ?? window.innerHeight;
      cv.width = cssW * dpr;
      cv.height = cssH * dpr;
      cv.style.width = `${cssW}px`;
      cv.style.height = `${cssH}px`;
      const c = cv.getContext('2d');
      if (c) c.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    const rect = this.canvasIx.parentElement?.getBoundingClientRect();
    this.proj = {
      cssWidth: rect?.width ?? window.innerWidth,
      cssHeight: rect?.height ?? window.innerHeight,
      dpr,
    };
    void state;
  }

  getProjection(): CameraProjection {
    return this.proj;
  }

  private syncKnowledgeOverlay(state: AppState): void {
    const el = document.getElementById('knowledge-overlay');
    if (!el) return;
    const node = state.knowledge.nodes.find((n) => n.id === state.knowledge.currentNodeId);
    el.textContent = node
      ? `${node.label}${node.chapter ? ` · 映射章节 «${node.chapter}»` : ''}`
      : '加载知识图谱…';
  }
}
