import type { WasmBridge } from '../../wasm/WasmBridge.js';
import type { CurveAffineFit } from '../../scene/pathFit.js';
import { fitWorldPolylineToCssViewWithFit, transformWorldVecToCss } from '../../scene/pathFit.js';

/**
 * **增量更新的几何快照**：全部顶点通道均为 TypedArray，禁止帧级分配。
 */
export class CurveObject {
  readonly xyWorld = new Float64Array(8192);
  readonly xyCss = new Float64Array(8192);
  readonly tangentsWorld = new Float64Array(8192);
  readonly normalsWorld = new Float64Array(8192);
  readonly tangentsCss = new Float64Array(8192);
  readonly normalsCss = new Float64Array(8192);
  readonly kappa = new Float64Array(4096);
  readonly scratchFit = new Float64Array(8192);

  sampleCount = 0;
  revision = BigInt(-1);
  fit: CurveAffineFit = { scale: 1, ox: 0, oy: 0 };

  private readonly fitSlot: { current: CurveAffineFit } = {
    current: { scale: 1, ox: 0, oy: 0 },
  };

  /**
   * 从 WASM 缓冲增量填充；若 revision 未变则立即返回 `false`。
   */
  syncFromWasm(
    wasm: WasmBridge,
    requestedSamples: number,
    view: { cssW: number; cssH: number },
  ): boolean {
    const rev = wasm.curveRevision();
    if (rev === this.revision && this.sampleCount === requestedSamples) {
      return false;
    }

    const { xyW, kap, tanW, norW, count } = wasm.pullFullCurveBuffers(requestedSamples);
    this.sampleCount = count;
    this.revision = rev;

    const doubles = count * 2;
    this.xyWorld.set(xyW.subarray(0, doubles));

    const fitted = fitWorldPolylineToCssViewWithFit(
      view,
      this.xyWorld.subarray(0, doubles),
      this.scratchFit,
      this.fitSlot,
    );
    this.fit = this.fitSlot.current;
    this.xyCss.set(fitted.subarray(0, doubles));

    this.kappa.set(kap.subarray(0, count));

    this.tangentsWorld.set(tanW.subarray(0, doubles));
    this.normalsWorld.set(norW.subarray(0, doubles));

    for (let i = 0; i < doubles; i += 2) {
      const tc = transformWorldVecToCss(tanW[i]!, tanW[i + 1]!, this.fit);
      const len = Math.hypot(tc.x, tc.y) + 1e-12;
      this.tangentsCss[i] = tc.x / len;
      this.tangentsCss[i + 1] = tc.y / len;
      const nc = transformWorldVecToCss(norW[i]!, norW[i + 1]!, this.fit);
      const lenN = Math.hypot(nc.x, nc.y) + 1e-12;
      this.normalsCss[i] = nc.x / lenN;
      this.normalsCss[i + 1] = nc.y / lenN;
    }

    return true;
  }

  seedDemoPolyline(view: { cssW: number; cssH: number }): void {
    if (view.cssW < 64 || view.cssH < 64) return;
    const demo = new Float64Array([
      view.cssW * 0.15,
      view.cssH * 0.65,
      view.cssW * 0.35,
      view.cssH * 0.35,
      view.cssW * 0.55,
      view.cssH * 0.72,
      view.cssW * 0.78,
      view.cssH * 0.4,
    ]);
    this.sampleCount = demo.length / 2;
    this.revision = BigInt(-1);
    this.xyCss.set(demo);
    this.xyWorld.set(demo);
    this.fit = { scale: 1, ox: 0, oy: 0 };
    for (let i = 0; i < this.sampleCount; i++) {
      this.kappa[i] = 0.002 + 0.001 * Math.sin(i * 0.35);
      const a = (i / Math.max(1, this.sampleCount - 1)) * Math.PI * 2;
      this.tangentsCss[i * 2] = Math.cos(a);
      this.tangentsCss[i * 2 + 1] = Math.sin(a);
      this.normalsCss[i * 2] = -Math.sin(a);
      this.normalsCss[i * 2 + 1] = Math.cos(a);
    }
  }

  /** 用于脏矩形合并：当前曲线在 CSS 像素中的轴对齐包围盒（含少量 padding）。 */
  computeCssBounds(cssW: number, cssH: number): { x: number; y: number; w: number; h: number } | null {
    const n = this.sampleCount;
    if (n < 2) return null;
    const lim = n * 2;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < lim; i += 2) {
      const x = this.xyCss[i]!;
      const y = this.xyCss[i + 1]!;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    const pad = 8;
    const x = Math.max(0, minX - pad);
    const y = Math.max(0, minY - pad);
    const w = Math.min(cssW - x, maxX - minX + pad * 2);
    const h = Math.min(cssH - y, maxY - minY + pad * 2);
    if (!(w > 1 && h > 1)) return null;
    return { x, y, w, h };
  }
}
