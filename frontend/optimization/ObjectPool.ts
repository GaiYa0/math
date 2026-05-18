/**
 * 通用对象池（粒子句柄 / 临时动画对象）。
 */
export class ObjectPool<T> {
  private readonly free: T[] = [];

  constructor(
    private readonly factory: () => T,
    private readonly reset?: (t: T) => void,
  ) {}

  acquire(): T {
    const t = this.free.pop();
    if (t) return t;
    return this.factory();
  }

  release(t: T): void {
    this.reset?.(t);
    this.free.push(t);
  }

  drain(): void {
    this.free.length = 0;
  }
}
