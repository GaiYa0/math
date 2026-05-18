import { describe, expect, it } from 'vitest';
import {
  cubicBezierDerivatives,
  planeCurveCurvaturePrimes,
  planeCurveSignedCurvaturePrimes,
  signedCurvatureExplicitYOfX,
  unitCircleCurvatureAt,
} from '../../frontend/math/formulas.js';

describe('曲率公式', () => {
  it('单位圆 κ=1', () => {
    expect(unitCircleCurvatureAt(0.25)).toBeCloseTo(1, 6);
  });

  it('直线 κ=0', () => {
    expect(planeCurveCurvaturePrimes(3, 0, 0, 0)).toBeCloseTo(0, 12);
  });

  it('显式 y=x² 原点 κ=2', () => {
    expect(signedCurvatureExplicitYOfX(0, 2)).toBeCloseTo(2, 12);
  });

  it('|κ_signed|=κ_unsigned', () => {
    const s = planeCurveSignedCurvaturePrimes(2, -1, 0.5, 1.2);
    const u = planeCurveCurvaturePrimes(2, -1, 0.5, 1.2);
    expect(Math.abs(s)).toBeCloseTo(u, 12);
  });

  it('三次 Bézier 有限曲率', () => {
    const { d1, d2 } = cubicBezierDerivatives(0.35, [
      { x: 0, y: 100 },
      { x: 120, y: 20 },
      { x: 200, y: 180 },
      { x: 340, y: 60 },
    ]);
    const κ = planeCurveCurvaturePrimes(d1.x, d1.y, d2.x, d2.y);
    expect(Number.isFinite(κ)).toBe(true);
    expect(κ).toBeGreaterThanOrEqual(0);
  });
});
