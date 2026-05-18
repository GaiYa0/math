/**
 * TypedArray 视图桥：避免 `.slice()` / 扩散分配，仅返回 subarray 视图。
 */
export class TypedArrayBridge {
  static viewF64(src: Float64Array, startEl: number, lengthEl: number): Float64Array {
    return src.subarray(startEl, startEl + lengthEl);
  }

  static viewF32(src: Float32Array, startEl: number, lengthEl: number): Float32Array {
    return src.subarray(startEl, startEl + lengthEl);
  }

  static copyInto(dst: Float64Array, src: Float64Array, count: number): void {
    dst.set(src.subarray(0, count), 0);
  }
}
