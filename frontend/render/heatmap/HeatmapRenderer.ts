import type { GradientMap } from './GradientMap.js';

export interface HeatmapStrokeBatchOpts {
  lineWidth?: number;
  globalAlpha?: number;
}

/**
 * 基于线段分组批量着色 polyline（每段独立 strokeStyle，仍单次路径以避免巨量状态抖动）。
 */
export class HeatmapRenderer {
  strokeHeatSegments(
    ctx: CanvasRenderingContext2D,
    xyCss: Float64Array,
    tVals: Float64Array,
    map: GradientMap,
    opts?: HeatmapStrokeBatchOpts,
  ): void {
    const n = Math.min(xyCss.length / 2 - 1, tVals.length - 1);
    if (n < 1) return;
    ctx.save();
    ctx.globalAlpha = opts?.globalAlpha ?? 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = opts?.lineWidth ?? 7;

    for (let i = 0; i < n; i++) {
      const ia = i * 2;
      const ib = ia + 2;
      const u = (tVals[i]! + tVals[i + 1]!) * 0.5;
      ctx.strokeStyle = map.sample(u);
      ctx.beginPath();
      ctx.moveTo(xyCss[ia]!, xyCss[ia + 1]!);
      ctx.lineTo(xyCss[ib]!, xyCss[ib + 1]!);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** 填充带状热力走廊（粗笔画热力底座）。 */
  strokeRibbon(ctx: CanvasRenderingContext2D, xyCss: Float64Array, tVals: Float64Array, map: GradientMap, lw = 14): void {
    this.strokeHeatSegments(ctx, xyCss, tVals, map, { lineWidth: lw, globalAlpha: 0.55 });
  }
}
