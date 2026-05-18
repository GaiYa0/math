/* tslint:disable */
/* eslint-disable */

/**
 * Reusable packed buffers for hot-path sampling (positions + κ + T + N interleaved).
 */
export class PackedCurveSampler {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Computes osculating circle centers into internal buffer (pairs cx, cy; NaN if κ≈0).
     */
    computeOsculatingCenters(eps: number): void;
    copyOscCentersInto(dst: Float32Array): number;
    /**
     * Copy packed samples into caller-provided `Float32Array` (must be ≥ packedLength).
     */
    copyPackedInto(dst: Float32Array): number;
    constructor();
    oscCentersLength(): number;
    /**
     * Convenience: returns clone — avoid on hot path.
     */
    packedSlice(): Float32Array;
    /**
     * Samples cubic Bézier defined by flat control points `[x0,y0,...,x3,y3]` (8 floats).
     */
    sampleBezier(control_xy: Float64Array, sample_count: number): boolean;
    /**
     * Same as `sample_bezier` but dispatches on `WasmCurveKind` for forward-compatible FFI.
     */
    sampleCurve(kind: WasmCurveKind, control_xy: Float64Array, sample_count: number): boolean;
    /**
     * Length of packed buffer (7 floats per sample).
     */
    readonly packedLength: number;
}

/**
 * Curve discriminant aligned with TS `CurveKind` enum.
 */
export enum WasmCurveKind {
    CubicBezier = 0,
}

export function initMathWasm(): void;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_packedcurvesampler_free: (a: number, b: number) => void;
    readonly packedcurvesampler_computeOsculatingCenters: (a: number, b: number) => void;
    readonly packedcurvesampler_copyOscCentersInto: (a: number, b: number, c: number, d: any) => number;
    readonly packedcurvesampler_copyPackedInto: (a: number, b: number, c: number, d: any) => number;
    readonly packedcurvesampler_new: () => number;
    readonly packedcurvesampler_oscCentersLength: (a: number) => number;
    readonly packedcurvesampler_packedLength: (a: number) => number;
    readonly packedcurvesampler_packedSlice: (a: number) => [number, number];
    readonly packedcurvesampler_sampleBezier: (a: number, b: number, c: number, d: number) => number;
    readonly packedcurvesampler_sampleCurve: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly initMathWasm: () => void;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
