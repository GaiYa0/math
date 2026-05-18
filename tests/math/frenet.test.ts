import { describe, expect, it } from 'vitest';
import { dot, frenetFrameFromDerivatives, planeCurveSignedCurvaturePrimes } from '../../frontend/math/formulas.js';

describe('Frenet 标架', () => {
  it('T·N=0 且单位长度', () => {
    const rp = { x: 2.2, y: -0.9 };
    const rpp = { x: -0.15, y: 0.42 };
    const f = frenetFrameFromDerivatives(rp, rpp);
    expect(dot(f.tangent, f.normal)).toBeCloseTo(0, 8);
    expect(Math.hypot(f.tangent.x, f.tangent.y)).toBeCloseTo(1, 8);
    expect(Math.hypot(f.normal.x, f.normal.y)).toBeCloseTo(1, 8);
  });

  it('标架曲率与平面公式一致', () => {
    const rp = { x: 1, y: -2 };
    const rpp = { x: 0.3, y: 0.8 };
    const f = frenetFrameFromDerivatives(rp, rpp);
    const k = planeCurveSignedCurvaturePrimes(rp.x, rp.y, rpp.x, rpp.y);
    expect(f.signedCurvature).toBeCloseTo(k, 10);
  });
});
