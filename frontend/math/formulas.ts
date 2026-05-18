/** 与 `src/math/curvature.rs` / `frenet.rs` 对齐的 TS 参考实现（验收与单元测试）。 */

export const EPS_LEN = 1e-14;

export function planeCurveSignedCurvaturePrimes(
  xp: number,
  yp: number,
  xpp: number,
  ypp: number,
): number {
  const cross = xp * ypp - yp * xpp;
  const speedSq = xp * xp + yp * yp;
  if (!Number.isFinite(cross) || !Number.isFinite(speedSq)) {
    throw new Error('plane_curve_signed: non-finite');
  }
  if (speedSq <= EPS_LEN * EPS_LEN) return 0;
  const speed = Math.sqrt(speedSq);
  const kappa = cross / (speedSq * speed);
  if (!Number.isFinite(kappa)) throw new Error('plane_curve_signed: kappa');
  return kappa;
}

export function planeCurveCurvaturePrimes(xp: number, yp: number, xpp: number, ypp: number): number {
  return Math.abs(planeCurveSignedCurvaturePrimes(xp, yp, xpp, ypp));
}

/** 显式图 $y=f(x)$：$\kappa = y'' / (1+y'^2)^{3/2}$（带符号）。 */
export function signedCurvatureExplicitYOfX(yPrime: number, yDoublePrime: number): number {
  const denom = (1 + yPrime * yPrime) ** 1.5;
  if (!Number.isFinite(denom) || denom <= EPS_LEN) return 0;
  const k = yDoublePrime / denom;
  if (!Number.isFinite(k)) throw new Error('explicit_y');
  return k;
}

export interface Vec2 {
  x: number;
  y: number;
}

/** 三次 Bézier 一阶 / 二阶导（控制点平面坐标）。 */
export function cubicBezierDerivatives(t: number, p: readonly Vec2[]): { d1: Vec2; d2: Vec2 } {
  if (p.length !== 4) throw new Error('cubicBezierDerivatives: need 4 control points');
  const p0 = p[0]!;
  const p1 = p[1]!;
  const p2 = p[2]!;
  const p3 = p[3]!;
  const mt = 1 - t;
  const d1x =
    3 * mt * mt * (p1.x - p0.x) + 6 * mt * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
  const d1y =
    3 * mt * mt * (p1.y - p0.y) + 6 * mt * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);
  const d2x = 6 * mt * (p2.x - 2 * p1.x + p0.x) + 6 * t * (p3.x - 2 * p2.x + p1.x);
  const d2y = 6 * mt * (p2.y - 2 * p1.y + p0.y) + 6 * t * (p3.y - 2 * p2.y + p1.y);
  return { d1: { x: d1x, y: d1y }, d2: { x: d2x, y: d2y } };
}

export interface FrenetFrame2 {
  tangent: Vec2;
  normal: Vec2;
  signedCurvature: number;
}

/** 与 Rust `frame_from_derivatives` 一致：CCW 垂直 + 符号曲率翻转法向。 */
export function frenetFrameFromDerivatives(rp: Vec2, rpp: Vec2): FrenetFrame2 {
  const signedK = planeCurveSignedCurvaturePrimes(rp.x, rp.y, rpp.x, rpp.y);
  const speed = Math.hypot(rp.x, rp.y);
  if (speed <= EPS_LEN) throw new Error('frenet: degenerate tangent');
  const tx = rp.x / speed;
  const ty = rp.y / speed;
  const perpX = -ty;
  const perpY = tx;
  const sign = signedK >= 0 ? 1 : -1;
  let nx = perpX * sign;
  let ny = perpY * sign;
  const nlen = Math.hypot(nx, ny);
  if (nlen <= EPS_LEN) throw new Error('frenet: degenerate normal');
  nx /= nlen;
  ny /= nlen;
  return {
    tangent: { x: tx, y: ty },
    normal: { x: nx, y: ny },
    signedCurvature: signedK,
  };
}

export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

/** 圆 $(\\cos t, \\sin t)$ 在任意 $t$ 处 $|\\kappa|=1$。 */
export function unitCircleCurvatureAt(_t: number): number {
  const xp = -Math.sin(_t);
  const yp = Math.cos(_t);
  const xpp = -Math.cos(_t);
  const ypp = -Math.sin(_t);
  return planeCurveCurvaturePrimes(xp, yp, xpp, ypp);
}
