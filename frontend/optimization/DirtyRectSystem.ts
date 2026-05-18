import type { CanvasManager } from '../render/canvas/CanvasManager.js';
import type { ClearStrategy } from '../render/canvas/CanvasManager.js';

type BBox = { x: number; y: number; w: number; h: number };

function merge(a: BBox, b: BBox): BBox {
  const x2 = Math.max(a.x + a.w, b.x + b.w);
  const y2 = Math.max(a.y + a.h, b.y + b.h);
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: x2 - x, h: y2 - y };
}

/**
 * 帧级脏矩形合并：默认回落 `full`（多层 Canvas 稳妥路径）。
 * experimentalLocalClear 开启且包围盒足够小时，graph 层局部 clearRect。
 */
export class DirtyRectCoordinator {
  static readonly instance = new DirtyRectCoordinator();

  private graphUnion: BBox | null = null;
  private experimentalLocalClear = false;

  setExperimentalLocalClear(v: boolean): void {
    this.experimentalLocalClear = v;
  }

  beginFrame(): void {
    this.graphUnion = null;
  }

  submitGraphBBox(bb: BBox | null): void {
    if (!bb || bb.w <= 1 || bb.h <= 1) return;
    this.graphUnion = this.graphUnion ? merge(this.graphUnion, bb) : { ...bb };
  }

  resolveStrategy(
    canvas: CanvasManager,
    cssW: number,
    cssH: number,
    density: 'full' | 'compact' = 'full',
  ): ClearStrategy {
    if (!this.experimentalLocalClear || density === 'compact') {
      return 'full';
    }
    const u = this.graphUnion;
    if (!u) return 'full';
    const screen = cssW * cssH;
    const area = Math.max(0, u.w) * Math.max(0, u.h);
    if (area >= screen * 0.62) return 'full';

    const pad = 28;
    const x = Math.max(0, u.x - pad);
    const y = Math.max(0, u.y - pad);
    const w = Math.min(cssW - x, u.w + pad * 2);
    const h = Math.min(cssH - y, u.h + pad * 2);
    canvas.layer('graph').invalidateRect(x, y, w, h);
    for (const role of ['background', 'interaction', 'effects', 'debug'] as const) {
      canvas.layer(role).invalidateFull();
    }
    return 'dirtyOnly';
  }
}
