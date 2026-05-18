/**
 * 插值向量（起点固定，终点可对齐外部目标）。
 */
export class VectorObject {
  x0 = 0;
  y0 = 0;
  x1 = 0;
  y1 = 0;
  /** 显示插值 $w\in[0,1]$。 */
  w = 1;

  setEnds(x0: number, y0: number, x1: number, y1: number): void {
    this.x0 = x0;
    this.y0 = y0;
    this.x1 = x1;
    this.y1 = y1;
  }

  tip(): { x: number; y: number } {
    const mx = this.x0 + (this.x1 - this.x0) * this.w;
    const my = this.y0 + (this.y1 - this.y0) * this.w;
    return { x: mx, y: my };
  }

  lerpToward(targetW: number, stiffness: number): void {
    this.w += (targetW - this.w) * stiffness;
  }
}
