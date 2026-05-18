/**
 * 空闲时回收：Blob URL / ImageBitmap / 临时纹理句柄。
 */
export class ResourceRecycler {
  private readonly q: Array<() => void> = [];

  enqueue(fn: () => void): void {
    this.q.push(fn);
    this.schedule();
  }

  private scheduled = false;
  private schedule(): void {
    if (this.scheduled) return;
    this.scheduled = true;
    const run = () => {
      this.scheduled = false;
      const idle =
        typeof requestIdleCallback !== 'undefined'
          ? (cb: IdleRequestCallback) => requestIdleCallback(cb, { timeout: 900 })
          : (cb: () => void) => setTimeout(cb, 32);
      idle(() => this.flushSome(4));
    };
    run();
  }

  private flushSome(max: number): void {
    let n = 0;
    while (n < max && this.q.length) {
      const fn = this.q.shift();
      try {
        fn?.();
      } catch {
        /* noop */
      }
      n++;
    }
    if (this.q.length) this.schedule();
  }

  dispose(): void {
    while (this.q.length) {
      try {
        this.q.shift()?.();
      } catch {
        /* noop */
      }
    }
  }
}
