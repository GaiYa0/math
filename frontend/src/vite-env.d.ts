/// <reference types="vite/client" />

declare module '@/wasm/math_wasm.js' {
  export enum WasmCurveKind {
    CubicBezier = 0,
  }

  export class PackedCurveSampler {
    constructor();
    free(): void;
    readonly packedLength: number;
    sampleBezier(control_xy: Float64Array, sample_count: number): boolean;
    sampleCurve(kind: WasmCurveKind, control_xy: Float64Array, sample_count: number): boolean;
    computeOsculatingCenters(eps: number): void;
    copyPackedInto(dst: Float32Array): number;
    copyOscCentersInto(dst: Float32Array): number;
    oscCentersLength(): number;
    packedSlice(): Float32Array;
  }

  export function initMathWasm(): void;

  export default function init(module_or_path?: unknown): Promise<unknown>;
}

declare module '*.wasm?url' {
  const src: string;
  export default src;
}
