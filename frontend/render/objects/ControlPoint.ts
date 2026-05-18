export type ControlPointState = 'idle' | 'hover' | 'active';

/**
 * 可拖拽控制点（实验区）；渲染侧只做几何与命中半径。
 */
export class ControlPoint {
  cx = 0;
  cy = 0;
  radius = 9;
  state: ControlPointState = 'idle';

  constructor(
    readonly index: number,
    radius?: number,
  ) {
    if (radius !== undefined) this.radius = radius;
  }

  contains(px: number, py: number): boolean {
    const dx = px - this.cx;
    const dy = py - this.cy;
    return dx * dx + dy * dy <= this.radius * this.radius;
  }

  renderHandle(ctx: CanvasRenderingContext2D, palette: { ring: string; core: string; glow: string }): void {
    ctx.save();
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = this.state === 'active' ? 22 : this.state === 'hover' ? 14 : 6;
    ctx.lineWidth = this.state === 'active' ? 3 : 2;
    ctx.strokeStyle = palette.ring;
    ctx.fillStyle = palette.core;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
