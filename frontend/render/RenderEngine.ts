import type { FrameStats } from './FrameScheduler.js';
import { Renderer2D } from './Renderer2D.js';
import { CanvasManager, type ClearStrategy } from './canvas/CanvasManager.js';
import type { CanvasLayerRole } from './canvas/CanvasLayer.js';

export type { CanvasLayerRole } from './canvas/CanvasLayer.js';
export { CANVAS_LAYER_ORDER } from './canvas/CanvasLayer.js';

/**
 * 宿主渲染入口：`CanvasManager` 调度多层 Canvas + 清屏策略。
 */
export class RenderEngine {
  readonly canvas: CanvasManager;
  private readonly rendererCache = new Map<CanvasLayerRole, Renderer2D>();

  constructor(mount: HTMLElement, measureTarget?: HTMLElement) {
    this.canvas = new CanvasManager(mount, measureTarget ?? mount);
  }

  mountLayers(): void {
    this.canvas.attach();
  }

  layer(role: CanvasLayerRole) {
    return this.canvas.layer(role);
  }

  renderer(role: CanvasLayerRole): Renderer2D {
    let r = this.rendererCache.get(role);
    if (!r) {
      r = new Renderer2D(this.canvas.layer(role).ctx, () => this.canvas.hidpi.metrics());
      this.rendererCache.set(role, r);
    }
    return r;
  }

  configurePointerTargets(opts: { graph?: boolean; interaction?: boolean }): void {
    const el = this.canvas.element;
    if (opts.graph !== undefined) {
      el.dataset.pointerGraph = opts.graph ? 'true' : 'false';
    }
    if (opts.interaction !== undefined) {
      el.dataset.pointerInteraction = opts.interaction ? 'true' : 'false';
    }
  }

  beginFrame(opts: {
    debugHud: boolean;
    stats: FrameStats;
    clearStrategy?: ClearStrategy;
  }): void {
    this.canvas.syncAllLayers();
    this.canvas.dispatchClear(opts.clearStrategy ?? 'full');
    if (opts.debugHud) {
      const dbg = this.renderer('debug');
      dbg.fillSolid('rgba(6,9,16,0.32)');
      const m = this.canvas.hidpi.metrics();
      const ctx = this.canvas.layer('debug').ctx;
      ctx.save();
      ctx.fillStyle = '#8bdcff';
      ctx.font = '12px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(
        `${opts.stats.fps.toFixed(0)} fps · ${opts.stats.frameMs.toFixed(2)} ms · ∫ ${opts.stats.updatesExecuted}`,
        10,
        m.cssH - 14,
      );
      ctx.fillText(
        `${Math.round(m.cssW)}×${Math.round(m.cssH)} · dpr ${m.dpr.toFixed(2)}`,
        10,
        22,
      );
      ctx.restore();
    }
  }

  endFrame(): void {}

  metrics(): { cssW: number; cssH: number; dpr: number } {
    return this.canvas.hidpi.metrics();
  }

  dispose(): void {
    this.rendererCache.clear();
    this.canvas.dispose();
  }
}
