/** 世界坐标 → CSS 视图的一致缩放（均匀缩放 + 平移）。 */
export interface CurveAffineFit {
  readonly scale: number;
  readonly ox: number;
  readonly oy: number;
}

/** 将 WASM 世界坐标折线映射到 CSS 视图（复用 scratch）。 */
export function fitWorldPolylineToCssView(
  view: { cssW: number; cssH: number },
  xyWorld: Float64Array,
  scratch: Float64Array,
): Float64Array {
  const fit: { current: CurveAffineFit } = {
    current: { scale: 1, ox: 0, oy: 0 },
  };
  return fitWorldPolylineToCssViewWithFit(view, xyWorld, scratch, fit);
}

/**
 * 与 `fitWorldPolylineToCssView` 相同，但额外写出仿射参数（用于控制点 / Frenet 向量）。
 */
export function fitWorldPolylineToCssViewWithFit(
  view: { cssW: number; cssH: number },
  xyWorld: Float64Array,
  scratch: Float64Array,
  fitOut: { current: CurveAffineFit },
): Float64Array {
  const n = xyWorld.length;
  if (n < 4) return xyWorld;
  let minx = Infinity;
  let miny = Infinity;
  let maxx = -Infinity;
  let maxy = -Infinity;
  for (let i = 0; i < n; i += 2) {
    const x = xyWorld[i]!;
    const y = xyWorld[i + 1]!;
    minx = Math.min(minx, x);
    miny = Math.min(miny, y);
    maxx = Math.max(maxx, x);
    maxy = Math.max(maxy, y);
  }
  const rw = maxx - minx + 1e-9;
  const rh = maxy - miny + 1e-9;
  const scale = 0.4 * Math.min(view.cssW / rw, view.cssH / rh);
  const mx = (minx + maxx) * 0.5;
  const my = (miny + maxy) * 0.5;
  const ox = view.cssW * 0.5 - mx * scale;
  const oy = view.cssH * 0.5 - my * scale;
  fitOut.current = { scale, ox, oy };
  if (scratch.length < n) {
    throw new Error('fitWorldPolylineToCssViewWithFit: scratch underrun');
  }
  for (let i = 0; i < n; i += 2) {
    scratch[i] = xyWorld[i]! * scale + ox;
    scratch[i + 1] = xyWorld[i + 1]! * scale + oy;
  }
  return scratch.subarray(0, n);
}

export function transformWorldVecToCss(
  vx: number,
  vy: number,
  fit: CurveAffineFit,
): { x: number; y: number } {
  return { x: vx * fit.scale, y: vy * fit.scale };
}

export function transformWorldPointToCss(
  wx: number,
  wy: number,
  fit: CurveAffineFit,
): { x: number; y: number } {
  return { x: wx * fit.scale + fit.ox, y: wy * fit.scale + fit.oy };
}

/** CSS 视图坐标 → WASM 世界坐标（与 `transformWorldPointToCss` 互为逆变换）。 */
export function transformCssPointToWorld(
  px: number,
  py: number,
  fit: CurveAffineFit,
): { wx: number; wy: number } {
  return {
    wx: (px - fit.ox) / fit.scale,
    wy: (py - fit.oy) / fit.scale,
  };
}
