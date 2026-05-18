import { ENGINE_ABI_VERSION_EXPECTED, type WasmJsExports } from './WasmTypes.js';

export interface WasmTelemetrySink {
  onBridge(kind: string, byteEstimate: number): void;
}

/**
 * JS ↔ Rust 边界：**静态 TypedArray 缓冲**，批量搬运几何通道。
 */
export class WasmBridge {
  private readonly wasm: WasmJsExports;
  private telemetry: WasmTelemetrySink | null = null;
  private readonly scratchXy = new Float64Array(8192);
  private readonly scratchKappa = new Float64Array(4096);
  private readonly scratchTan = new Float64Array(8192);
  private readonly scratchNor = new Float64Array(8192);
  private readonly scratchCtrl = new Float64Array(32);

  constructor(wasm: WasmJsExports) {
    this.wasm = wasm;
  }

  setTelemetrySink(sink: WasmTelemetrySink | null): void {
    this.telemetry = sink;
  }

  wasmMemoryPages(): number {
    const mem = (this.wasm as unknown as { memory?: WebAssembly.Memory }).memory;
    return mem instanceof WebAssembly.Memory ? mem.buffer.byteLength / 65536 : 0;
  }

  assertAbi(): number {
    const v = this.wasm.engineAbiVersion();
    if (v !== ENGINE_ABI_VERSION_EXPECTED) {
      throw new Error(`WASM ABI mismatch: JS expects ${ENGINE_ABI_VERSION_EXPECTED}, got ${v}`);
    }
    return v;
  }

  bootstrapKernel(): void {
    this.wasm.engineBootstrap();
  }

  tick(dtSecs: number): void {
    this.wasm.engineTick(dtSecs);
  }

  curveRevision(): bigint {
    try {
      const r = this.wasm.curveRevision();
      return typeof r === 'bigint' ? r : BigInt(Number(r));
    } catch {
      return BigInt(0);
    }
  }

  curveSampleCount(): number {
    try {
      const n = Number(this.wasm.curveSampleCount());
      if (!Number.isFinite(n)) return 96;
      return Math.min(4096, Math.max(2, Math.floor(n)));
    } catch {
      return 96;
    }
  }

  pullFullCurveBuffers(requestedSamples: number): {
    xyW: Float64Array;
    kap: Float64Array;
    tanW: Float64Array;
    norW: Float64Array;
    count: number;
  } {
    const cap = Math.min(requestedSamples, this.curveSampleCount(), 4096);
    this.wasm.sampleCurveInto(this.scratchXy);
    this.wasm.computeCurvatureInto(this.scratchKappa);
    this.wasm.sampleTangentInto(this.scratchTan);
    this.wasm.sampleNormalInto(this.scratchNor);
    const doubles = cap * 2;
    this.telemetry?.onBridge('pullCurve', cap * 56);
    return {
      xyW: this.scratchXy.subarray(0, doubles),
      kap: this.scratchKappa.subarray(0, cap),
      tanW: this.scratchTan.subarray(0, doubles),
      norW: this.scratchNor.subarray(0, doubles),
      count: cap,
    };
  }

  /** 控制点世界坐标（平坦 `[x,y]*4`）。 */
  pullControlWorldFlat(): Float64Array {
    this.wasm.sampleControlPointsInto(this.scratchCtrl);
    this.telemetry?.onBridge('pullControl', 8 * 8);
    return this.scratchCtrl.subarray(0, 8);
  }

  updateControlPoint(controlIdx: number, x: number, y: number): void {
    this.wasm.updateControlPoint(controlIdx, x, y);
  }

  setCurveKind(kind: number): void {
    this.wasm.setCurveKind(kind);
  }

  setCurveSampleCount(n: number): void {
    this.wasm.setCurveSampleCount(n);
  }

  uploadDiscreteCurveInto(xy: Float64Array): void {
    this.wasm.uploadDiscreteCurveInto(xy);
  }

  ping(): boolean {
    return this.wasm.pingEngine();
  }
}
