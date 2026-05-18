/**
 * 预留 SharedArrayBuffer / WASM linear memory 共享视图（需 COOP/COEP）。
 */
export class SharedBufferManager {
  private sab: SharedArrayBuffer | null = null;

  tryAcquire(byteLength: number): SharedArrayBuffer | null {
    try {
      if (typeof SharedArrayBuffer === 'undefined') return null;
      this.sab = new SharedArrayBuffer(byteLength);
      return this.sab;
    } catch {
      return null;
    }
  }

  release(): void {
    this.sab = null;
  }
}
