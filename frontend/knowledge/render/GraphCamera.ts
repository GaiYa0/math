/**
 * 2D 相机：缩放 / 平移 + 平滑跟踪焦点节点。
 */
export class GraphCamera {
  cx = 0;
  cy = 0;
  zoom = 1;
  /** 目标（平滑 Damper）。 */
  targetCx = 0;
  targetCy = 0;
  targetZoom = 1;

  frame(dt: number, smoothness = 10): void {
    const k = 1 - Math.exp(-smoothness * dt);
    this.cx += (this.targetCx - this.cx) * k;
    this.cy += (this.targetCy - this.cy) * k;
    this.zoom += (this.targetZoom - this.zoom) * k;
    this.zoom = Math.min(2.8, Math.max(0.42, this.zoom));
  }

  focusOn(wx: number, wy: number, zoomHint?: number): void {
    this.targetCx = wx;
    this.targetCy = wy;
    if (zoomHint !== undefined) this.targetZoom = zoomHint;
  }

  worldToScreen(wx: number, wy: number, cssW: number, cssH: number): { x: number; y: number } {
    const sx = cssW * 0.5 + (wx - this.cx) * this.zoom;
    const sy = cssH * 0.5 + (wy - this.cy) * this.zoom;
    return { x: sx, y: sy };
  }

  screenToWorld(px: number, py: number, cssW: number, cssH: number): { x: number; y: number } {
    const wx = this.cx + (px - cssW * 0.5) / this.zoom;
    const wy = this.cy + (py - cssH * 0.5) / this.zoom;
    return { x: wx, y: wy };
  }

  wheelZoom(deltaY: number, pivotWx: number, pivotWy: number, cssW: number, cssH: number): void {
    const factor = Math.exp(-deltaY * 0.0014);
    const nz = Math.min(2.8, Math.max(0.42, this.targetZoom * factor));
    const before = this.worldToScreen(pivotWx, pivotWy, cssW, cssH);
    this.targetZoom = nz;
    const wx = this.cx + (before.x - cssW * 0.5) / nz;
    const wy = this.cy + (before.y - cssH * 0.5) / nz;
    this.targetCx = pivotWx - (before.x - cssW * 0.5) / nz;
    this.targetCy = pivotWy - (before.y - cssH * 0.5) / nz;
  }
}
