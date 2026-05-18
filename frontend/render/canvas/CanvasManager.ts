import {
  CANVAS_LAYER_ORDER,
  type CanvasLayerRole,
  CanvasLayer,
} from './CanvasLayer.js';
import { CanvasPool } from './CanvasPool.js';
import { HiDPIRenderer } from './HiDPIRenderer.js';

export type ClearStrategy = 'full' | 'dirtyOnly';

/**
 * 多层 Canvas 宿主：创建 / 池化 / DPI / 清屏调度。
 */
export class CanvasManager {
  readonly hidpi = new HiDPIRenderer();
  private readonly pool = new CanvasPool();
  private readonly layers = new Map<CanvasLayerRole, CanvasLayer>();
  private resizeQueued = false;
  private ro: ResizeObserver | null = null;

  /**
   * @param mount Canvas 层挂载点（可在视差层内被 CSS transform）。
   * @param measureTarget 度量用的稳定盒子（通常为 `#cs-root`，不受相机缩放影响）。
   */
  constructor(
    private readonly mount: HTMLElement,
    private readonly measureTarget: HTMLElement,
  ) {}

  /** 首次挂载层（幂等）。 */
  attach(): void {
    if (this.layers.size > 0) return;

    for (const role of CANVAS_LAYER_ORDER) {
      const canvas = this.pool.acquire();
      const ctx = canvas.getContext('2d', {
        alpha: true,
        desynchronized: true,
      });
      if (!ctx) throw new Error(`CanvasManager: 2D context unavailable (${role})`);
      const layer = new CanvasLayer(role, canvas, ctx);
      this.layers.set(role, layer);
      this.mount.appendChild(layer.wrap);
    }

    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.scheduleResize());
      this.ro.observe(this.measureTarget);
    } else {
      window.addEventListener('resize', () => this.scheduleResize());
    }
    this.scheduleResize();
  }

  private scheduleResize(): void {
    if (this.resizeQueued) return;
    this.resizeQueued = true;
    requestAnimationFrame(() => {
      this.resizeQueued = false;
      this.syncAllLayers();
    });
  }

  /** 测量容器并对全部层应用 backing-store + transform；resize 后标记整层脏。 */
  syncAllLayers(): void {
    this.hidpi.measure(this.measureTarget);
    for (const layer of this.layers.values()) {
      this.hidpi.apply(layer.canvas, layer.ctx);
      layer.invalidateFull();
    }
  }

  layer(role: CanvasLayerRole): CanvasLayer {
    const L = this.layers.get(role);
    if (!L) throw new Error(`CanvasManager: layer '${role}' not attached`);
    return L;
  }

  /**
   * 帧清屏调度：`full` 用于 Phase 4 默认稳妥路径；`dirtyOnly` 仅在层自行 `invalidateRect` 后清除局部。
   */
  dispatchClear(strategy: ClearStrategy): void {
    if (strategy === 'full') {
      for (const layer of this.layers.values()) {
        layer.invalidateFull();
        layer.clearKnownDirty(this.hidpi);
      }
      return;
    }
    for (const layer of this.layers.values()) {
      const peek = layer.peekDirty();
      if (peek.kind !== 'none') {
        layer.clearKnownDirty(this.hidpi);
      }
    }
  }

  /** resize 后首帧或销毁前完整复位。 */
  forceClearAll(): void {
    for (const layer of this.layers.values()) {
      layer.forceClear(this.hidpi);
    }
  }

  get element(): HTMLElement {
    return this.mount;
  }

  /** 视差：各层 wrap 独立 transform（GPU 友好）。未传入的层复位为 none。 */
  setLayerParallaxPx(offsets: Partial<Record<CanvasLayerRole, { x: number; y: number }>>): void {
    for (const role of CANVAS_LAYER_ORDER) {
      const layer = this.layers.get(role);
      if (!layer) continue;
      const o = offsets[role];
      if (!o || (o.x === 0 && o.y === 0)) {
        layer.wrap.style.transform = 'none';
        layer.wrap.style.willChange = 'auto';
      } else {
        layer.wrap.style.willChange = 'transform';
        layer.wrap.style.transform = `translate3d(${o.x}px, ${o.y}px, 0)`;
      }
    }
  }

  dispose(): void {
    if (this.ro) this.ro.disconnect();
    this.ro = null;
    for (const layer of this.layers.values()) {
      layer.wrap.remove();
      this.pool.release(layer.canvas);
    }
    this.layers.clear();
    this.pool.drain();
  }
}
