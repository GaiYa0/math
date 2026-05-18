import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FORMULA_WORLD_SCALE,
  evalParametricAt,
  normalizeTex,
  sampleParametricWorldPolyline,
} from '../frontend/math/parametricEval.js';

describe('normalizeTex', () => {
  it('maps LaTeX-style trig', () => {
    expect(normalizeTex('\\sin t')).toContain('sin');
    expect(normalizeTex('\\cos\\left(t\\right)')).toContain('cos');
  });
});

describe('evalParametricAt', () => {
  it('evaluates sin/cos at circle point', () => {
    const r = evalParametricAt('sin(t)', 'cos(t)', 0);
    expect(r.ok).toBe(true);
    if (r.ok && 'x' in r && r.x !== undefined && r.y !== undefined) {
      expect(r.x).toBeCloseTo(0, 5);
      expect(r.y).toBeCloseTo(1, 5);
    }
  });

  it('rejects empty', () => {
    const r = evalParametricAt('', 't', 0);
    expect(r.ok).toBe(false);
  });

  it('rejects unknown identifier', () => {
    const r = evalParametricAt('foo', 't', 0);
    expect(r.ok).toBe(false);
  });

  it('rejects divide by zero', () => {
    const r = evalParametricAt('1/(t-t)', 't', 0.25);
    expect(r.ok).toBe(false);
  });
});

describe('sampleParametricWorldPolyline', () => {
  it('builds scaled circle samples', () => {
    const n = 32;
    const res = sampleParametricWorldPolyline('\\cos t', '\\sin t', n, DEFAULT_FORMULA_WORLD_SCALE);
    expect(res.ok).toBe(true);
    expect(res.xy?.length).toBe(n * 2);
    const ix = 0;
    const iy = 1;
    expect(res.xy![ix]!).toBeCloseTo(DEFAULT_FORMULA_WORLD_SCALE, 5);
    expect(res.xy![iy]!).toBeCloseTo(0, 5);
  });
});
