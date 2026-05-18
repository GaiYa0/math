/**
 * 逻辑 2D 相机 —— 数值边界与 zoom 约束（渲染侧通过 CSS transform 应用）。
 */
export class Camera2D {
  /** CSS 像素偏移（相对于视口中心）。 */
  x = 0;
  y = 0;
  /** 均匀缩放（1 = 原始）。 */
  zoom = 1;
  minZoom = 0.74;
  maxZoom = 1.42;

  clampZoom(): void {
    this.zoom = Math.min(this.maxZoom, Math.max(this.minZoom, this.zoom));
  }
}
