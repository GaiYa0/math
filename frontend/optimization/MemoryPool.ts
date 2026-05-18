/**
 * Float32 / Float64 环形缓冲池，避免火焰图热点分配。
 */
export class MemoryPool {
  private readonly f32: Float32Array[] = [];
  private readonly f64: Float64Array[] = [];

  acquireF32(length: number): Float32Array {
    const buf = this.f32.pop();
    if (buf && buf.length >= length) return buf.subarray(0, length);
    return new Float32Array(length);
  }

  releaseF32(b: Float32Array): void {
    if (this.f32.length < 16) this.f32.push(b);
  }

  acquireF64(length: number): Float64Array {
    const buf = this.f64.pop();
    if (buf && buf.length >= length) return buf.subarray(0, length);
    return new Float64Array(length);
  }

  releaseF64(b: Float64Array): void {
    if (this.f64.length < 16) this.f64.push(b);
  }

  drain(): void {
    this.f32.length = 0;
    this.f64.length = 0;
  }
}
