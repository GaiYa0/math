/**
 * 2D Canvas 批量线段绘制（减少状态切换）。
 */
export class RenderBatcher {
  flushPolyline(ctx: CanvasRenderingContext2D, xy: Float32Array, count: number, closed = false): void {
    if (count < 2) return;
    ctx.beginPath();
    ctx.moveTo(xy[0]!, xy[1]!);
    for (let i = 1; i < count; i++) {
      const ix = i * 2;
      ctx.lineTo(xy[ix]!, xy[ix + 1]!);
    }
    if (closed) ctx.closePath();
  }

  flushVectors(
    ctx: CanvasRenderingContext2D,
    origins: Float32Array,
    dirs: Float32Array,
    count: number,
    scale: number,
  ): void {
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const ox = origins[i * 2]!;
      const oy = origins[i * 2 + 1]!;
      const dx = dirs[i * 2]! * scale;
      const dy = dirs[i * 2 + 1]! * scale;
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + dx, oy + dy);
    }
  }
}
