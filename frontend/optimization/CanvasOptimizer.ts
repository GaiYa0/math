/**
 * Canvas 2D 上下文与宿主 CSS 提示（GPU / 合成）。
 */
export class CanvasOptimizer {
  /** 推荐 ctx 创建选项（已在 CanvasManager 使用 desynchronized）。 */
  static recommendContextOpts(): CanvasRenderingContext2DSettings {
    return {
      alpha: true,
      desynchronized: true,
    };
  }

  /** 降低移动端合成成本：提示仅 transform/opacity 动画。 */
  static hintCompositorLayers(el: HTMLElement, enable: boolean): void {
    el.style.willChange = enable ? 'transform, opacity' : 'auto';
  }
}
