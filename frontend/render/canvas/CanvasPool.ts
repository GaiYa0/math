/**
 * Canvas DOM 节点池：避免 Scene 切换或 resize 风暴下的频繁分配。
 */
export class CanvasPool {
  private readonly stack: HTMLCanvasElement[] = [];

  acquire(): HTMLCanvasElement {
    const el = this.stack.pop();
    if (el) return el;
    return document.createElement('canvas');
  }

  release(el: HTMLCanvasElement): void {
    el.width = 0;
    el.height = 0;
    el.removeAttribute('style');
    this.stack.push(el);
  }

  /** 测试 / teardown：排空池。 */
  drain(): void {
    this.stack.length = 0;
  }
}
