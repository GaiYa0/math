/**
 * wasm-bindgen 导出镜像（与 `src/wasm/exports.rs` 对齐）。
 */
export const ENGINE_ABI_VERSION_EXPECTED = 3;

/** Rust `CurveKind` 与 `setCurveKind` 数值对齐（非 wasm-bindgen 生成的重复枚举）。 */
export const WasmCurveDrivingKind = {
  bezier: 0,
  discreteHost: 1,
} as const;


/** Rust WASM glue 的宿主视图（失败路径抛 JsValue）。 */
export interface WasmJsExports {
  default(): Promise<void>;
  engineAbiVersion(): number;
  pingEngine(): boolean;
  engineBootstrap(): void;
  engineTick(dtSecs: number): void;
  generateCurve(): void;
  sampleCurveInto(dst: Float64Array): void;
  computeCurvatureInto(dst: Float64Array): void;
  sampleTangentInto(dst: Float64Array): void;
  sampleNormalInto(dst: Float64Array): void;
  sampleControlPointsInto(dst: Float64Array): void;
  curveSampleCount(): number;
  curveRevision(): bigint;
  updateControlPoint(idx: number, x: number, y: number): void;
  setCurveKind(kind: number): void;
  setCurveSampleCount(n: number): void;
  uploadDiscreteCurveInto(src: Float64Array): void;
}
