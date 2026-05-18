/**
 * TypedArray 访问封装：配合 noUncheckedIndexedAccess，集中边界处理。
 */

export function readF64(arr: Float64Array, index: number): number {
  const v = arr[index];
  if (v === undefined) {
    console.warn('[bufferAccess] Float64Array OOB', { index, len: arr.length });
    return 0;
  }
  return v;
}

export function readF32(arr: Float32Array, index: number): number {
  const v = arr[index];
  if (v === undefined) {
    console.warn('[bufferAccess] Float32Array OOB', { index, len: arr.length });
    return 0;
  }
  return v;
}
