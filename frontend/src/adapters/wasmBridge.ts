import init, { initMathWasm, PackedCurveSampler } from '@/wasm/math_wasm.js';
import wasmUrl from '@/wasm/math_wasm_bg.wasm?url';

export type { PackedCurveSampler };

export interface WasmMathRuntime {
  sampler: PackedCurveSampler;
}

let runtimePromise: Promise<WasmMathRuntime> | null = null;

export async function loadWasmMath(): Promise<WasmMathRuntime> {
  if (runtimePromise) return runtimePromise;
  runtimePromise = (async () => {
    await init(wasmUrl);
    initMathWasm();
    const sampler = new PackedCurveSampler();
    return { sampler };
  })();
  return runtimePromise;
}
