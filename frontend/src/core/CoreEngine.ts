import type { Action } from '@/state/actions';
import type { AppState } from '@/state/types';
import { initialState, rootReducer } from '@/state/reducer';
import type { WasmMathRuntime } from '@/adapters/wasmBridge';
import { WasmCurveKind } from '@/wasm/math_wasm.js';

export type Listener = () => void;

export interface EngineModule {
  readonly id: string;
  onAttach(core: CoreEngine): void;
  onDetach?(): void;
  onFrame?(core: CoreEngine, dt: number): void;
}

export class CoreEngine {
  private state: AppState = initialState();
  private listeners = new Set<Listener>();
  private modules: EngineModule[] = [];
  private raf = 0;
  private lastTs = 0;
  private wasm: WasmMathRuntime | null = null;
  private mathScratchPacked: Float32Array = new Float32Array(0);
  private mathScratchOsc: Float32Array = new Float32Array(0);

  constructor(private wasmLoader: () => Promise<WasmMathRuntime>) {}

  getState(): AppState {
    return this.state;
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  dispatch(action: Action): void {
    this.state = rootReducer(this.state, action);
    this.listeners.forEach((l) => l());
  }

  register(mod: EngineModule): void {
    this.modules.push(mod);
    mod.onAttach(this);
  }

  async bootstrap(): Promise<void> {
    this.wasm = await this.wasmLoader();
  }

  start(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.lastTs = performance.now();
    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      if (!document.hidden) {
        this.dispatch({ type: 'anim/tick', dt });
        this.syncMathFromWasm();
      }
      this.modules.forEach((m) => {
        m.onFrame?.(this, dt);
      });
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  destroy(): void {
    this.stop();
    this.modules.forEach((m) => m.onDetach?.());
    this.modules = [];
    this.listeners.clear();
  }

  private syncMathFromWasm(): void {
    if (!this.wasm) return;
    const { curve, mathResults } = this.state;
    if (curve.revision === mathResults.revision) return;

    const ok = this.wasm.sampler.sampleCurve(
      WasmCurveKind.CubicBezier,
      curve.controlFlat,
      curve.sampleCount,
    );
    if (!ok) return;

    const packedLen = this.wasm.sampler.packedLength;
    if (this.mathScratchPacked.length < packedLen) {
      this.mathScratchPacked = new Float32Array(packedLen);
    }
    this.wasm.sampler.copyPackedInto(this.mathScratchPacked.subarray(0, packedLen));

    this.wasm.sampler.computeOsculatingCenters(1e-4);
    const oscLen = this.wasm.sampler.oscCentersLength();
    if (this.mathScratchOsc.length < oscLen) {
      this.mathScratchOsc = new Float32Array(oscLen);
    }
    this.wasm.sampler.copyOscCentersInto(this.mathScratchOsc.subarray(0, oscLen));

    const packedCopy = new Float32Array(packedLen);
    packedCopy.set(this.mathScratchPacked.subarray(0, packedLen));
    const oscCopy = new Float32Array(oscLen);
    oscCopy.set(this.mathScratchOsc.subarray(0, oscLen));

    this.dispatch({
      type: 'math/setSamples',
      packed: packedCopy,
      oscCenters: oscCopy,
      revision: curve.revision,
    });
  }
}
