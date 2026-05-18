export interface MemorySnapshot {
  jsHeapUsedMb: number | null;
  jsHeapTotalMb: number | null;
  wasmPagesApproxMb: number | null;
  particleBytesEstimate: number;
  canvasBackingEstimateMb: number;
}

/**
 * 采样 JS Heap / WASM / 粒子与 Canvas 近似占用（Chrome performance.memory）。
 */
export class MemoryTracker {
  wasmMemoryPages = 0;
  particleCount = 0;
  particleStrideBytes = 28;
  cssW = 0;
  cssH = 0;
  dpr = 1;
  layerCount = 5;

  setWasmPages(pages: number): void {
    this.wasmMemoryPages = Math.max(0, pages);
  }

  setParticleTelemetry(count: number, strideBytes?: number): void {
    this.particleCount = count;
    if (strideBytes !== undefined) this.particleStrideBytes = strideBytes;
  }

  setCanvasMetrics(cssW: number, cssH: number, dpr: number): void {
    this.cssW = cssW;
    this.cssH = cssH;
    this.dpr = dpr;
  }

  sample(): MemorySnapshot {
    const perf = performance as Performance & {
      memory?: { usedJSHeapSize: number; totalJSHeapSize: number };
    };
    const mem = perf.memory;
    const particleBytes = this.particleCount * this.particleStrideBytes;
    const px = this.cssW * this.dpr * this.cssH * this.dpr * 4 * this.layerCount;
    const canvasMb = px / (1024 * 1024);
    const wasmMb = (this.wasmMemoryPages * 65536) / (1024 * 1024);

    return {
      jsHeapUsedMb: mem ? mem.usedJSHeapSize / (1024 * 1024) : null,
      jsHeapTotalMb: mem ? mem.totalJSHeapSize / (1024 * 1024) : null,
      wasmPagesApproxMb: this.wasmMemoryPages > 0 ? wasmMb : null,
      particleBytesEstimate: particleBytes,
      canvasBackingEstimateMb: canvasMb,
    };
  }
}
