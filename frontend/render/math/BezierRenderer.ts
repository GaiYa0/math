/**
 * Bézier 专用绘制：控制网 + De Casteljau 动态演示。
 */
export class BezierRenderer {
  cubicEval(p: Float64Array, t: number): { x: number; y: number } {
    const u = 1 - t;
    const uu = u * u;
    const tt = t * t;
    const x =
      uu * u * p[0]! +
      3 * uu * t * p[2]! +
      3 * u * tt * p[4]! +
      tt * t * p[6]!;
    const y =
      uu * u * p[1]! +
      3 * uu * t * p[3]! +
      3 * u * tt * p[5]! +
      tt * t * p[7]!;
    return { x, y };
  }

  quadraticEval(p: Float64Array, t: number): { x: number; y: number } {
    const u = 1 - t;
    const x = u * u * p[0]! + 2 * u * t * p[2]! + t * t * p[4]!;
    const y = u * u * p[1]! + 2 * u * t * p[3]! + t * t * p[5]!;
    return { x, y };
  }

  /** `flat` 为交错 `[x,y]` × 4 控制点（三次）。 */
  renderCubicNet(ctx: CanvasRenderingContext2D, flatCss: Float64Array, strokeStyle: string): void {
    if (flatCss.length < 8) return;
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = 0.55;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(flatCss[0]!, flatCss[1]!);
    for (let i = 2; i < 8; i += 2) {
      ctx.lineTo(flatCss[i]!, flatCss[i + 1]!);
    }
    ctx.stroke();
    ctx.restore();
  }

  renderCubicCurve(
    ctx: CanvasRenderingContext2D,
    flatCss: Float64Array,
    segments: number,
    strokeStyle: string,
    lw: number,
  ): void {
    if (flatCss.length < 8 || segments < 8) return;
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    const p0 = this.cubicEval(flatCss, 0);
    ctx.moveTo(p0.x, p0.y);
    for (let i = 1; i <= segments; i++) {
      const t = i / segments;
      const p = this.cubicEval(flatCss, t);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  /** De Casteljau：在当前参数 `t` 绘制递归细分三角网轮廓（示意图）。 */
  renderCasteljauHull(ctx: CanvasRenderingContext2D, flatCss: Float64Array, t: number): void {
    if (flatCss.length < 8) return;
    const lerp = (ax: number, ay: number, bx: number, by: number, u: number) => ({
      x: ax + (bx - ax) * u,
      y: ay + (by - ay) * u,
    });
    const u = t;
    const p0 = { x: flatCss[0]!, y: flatCss[1]! };
    const p1 = { x: flatCss[2]!, y: flatCss[3]! };
    const p2 = { x: flatCss[4]!, y: flatCss[5]! };
    const p3 = { x: flatCss[6]!, y: flatCss[7]! };
    const q01 = lerp(p0.x, p0.y, p1.x, p1.y, u);
    const q12 = lerp(p1.x, p1.y, p2.x, p2.y, u);
    const q23 = lerp(p2.x, p2.y, p3.x, p3.y, u);
    const q012 = lerp(q01.x, q01.y, q12.x, q12.y, u);
    const q123 = lerp(q12.x, q12.y, q23.x, q23.y, u);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,184,255,0.55)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(q01.x, q01.y);
    ctx.lineTo(q12.x, q12.y);
    ctx.lineTo(q23.x, q23.y);
    ctx.moveTo(q012.x, q012.y);
    ctx.lineTo(q123.x, q123.y);
    ctx.stroke();
    ctx.fillStyle = 'rgba(140,255,214,0.85)';
    for (const pt of [q01, q12, q23, q012, q123]) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
