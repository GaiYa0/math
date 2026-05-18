import type { HiDPIRenderer } from './HiDPIRenderer.js';

/** 自下而上的绘制栈顺序（与 CSS `z-index` 叠加顺序一致）。 */
export type CanvasLayerRole =
  | 'background'
  | 'graph'
  | 'interaction'
  | 'effects'
  | 'debug';

export const CANVAS_LAYER_ORDER: readonly CanvasLayerRole[] = [
  'background',
  'graph',
  'interaction',
  'effects',
  'debug',
] as const;

/** 脏矩形合并策略下的单一区域描述。 */
export type DirtyRegion =
  | { kind: 'none' }
  | { kind: 'full' }
  | { kind: 'rect'; x: number; y: number; w: number; h: number };

function mergeDirty(a: DirtyRegion, x: number, y: number, w: number, h: number): DirtyRegion {
  if (a.kind === 'full') return a;
  if (a.kind === 'none') return { kind: 'rect', x, y, w, h };
  const x2 = Math.max(a.x + a.w, x + w);
  const y2 = Math.max(a.y + a.h, y + h);
  const nx = Math.min(a.x, x);
  const ny = Math.min(a.y, y);
  return { kind: 'rect', x: nx, y: ny, w: x2 - nx, h: y2 - ny };
}

/**
 * 单层 Canvas：脏标记 + 局部清屏（默认全层清理由 CanvasManager 调度）。
 */
export class CanvasLayer {
  readonly wrap: HTMLDivElement;
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  private dirty: DirtyRegion = { kind: 'full' };

  constructor(
    readonly role: CanvasLayerRole,
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
  ) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.wrap = document.createElement('div');
    this.wrap.className = 'cs-layer-wrap';
    this.wrap.dataset.layer = role;
    this.wrap.appendChild(canvas);
  }

  /** 标记整层待清屏。 */
  invalidateFull(): void {
    this.dirty = { kind: 'full' };
  }

  /** 合并局部脏区（padding 吸收抗锯齿晕圈）。 */
  invalidateRect(x: number, y: number, w: number, h: number, pad = 12): void {
    this.dirty = mergeDirty(this.dirty, x - pad, y - pad, w + pad * 2, h + pad * 2);
  }

  consumeDirtyState(): DirtyRegion {
    const d = this.dirty;
    this.dirty = { kind: 'none' };
    return d;
  }

  peekDirty(): DirtyRegion {
    return this.dirty;
  }

  /** 执行清屏；应在帧开头调用。 */
  clearKnownDirty(hidpi: HiDPIRenderer): void {
    const state = this.consumeDirtyState();
    const { cssW, cssH } = hidpi.metrics();
    if (state.kind === 'none') return;
    if (state.kind === 'full') {
      this.ctx.clearRect(0, 0, cssW, cssH);
      return;
    }
    const { x, y, w, h } = state;
    this.ctx.clearRect(x, y, w, h);
  }

  /** 强制整屏清除（resize / DPR 变更）。 */
  forceClear(hidpi: HiDPIRenderer): void {
    const { cssW, cssH } = hidpi.metrics();
    this.ctx.clearRect(0, 0, cssW, cssH);
    this.dirty = { kind: 'none' };
  }
}
