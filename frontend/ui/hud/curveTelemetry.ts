import type { CurveObject } from '../../render/objects/CurveObject.js';
import type { CurveTelemetrySnapshot } from '../core/types.js';

export function summarizeCurveObject(
  curve: CurveObject,
  revision: bigint,
  controlFlatWorld: Float64Array | null = null,
): CurveTelemetrySnapshot {
  const n = curve.sampleCount;
  let sum = 0;
  let mx = 0;
  for (let i = 0; i < n; i++) {
    const k = Math.abs(curve.kappa[i]!);
    sum += k;
    mx = Math.max(mx, k);
  }
  const mean = n ? sum / n : 0;
  const rhoEstimate = mean > 1e-12 ? 1 / mean : Number.POSITIVE_INFINITY;
  const mid = Math.min(n - 1, Math.max(0, Math.floor(n / 2)));
  const ix = mid * 2;
  const tangentPreview =
    n > 0
      ? { x: curve.tangentsWorld[ix]!, y: curve.tangentsWorld[ix + 1]! }
      : null;
  const normalPreview =
    n > 0 ? { x: curve.normalsWorld[ix]!, y: curve.normalsWorld[ix + 1]! } : null;

  return {
    sampleCount: n,
    meanKappa: mean,
    maxKappa: mx,
    rhoEstimate,
    tangentPreview,
    normalPreview,
    controlFlatWorld,
    revisionLabel: revision.toString(),
  };
}
