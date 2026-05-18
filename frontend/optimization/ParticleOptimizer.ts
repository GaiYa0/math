import type { UiDensity } from '../state/AppState.js';

/**
 * 粒子预算：compact / reduced motion 自动降级。
 */
export class ParticleOptimizer {
  static effectiveMax(baseMax: number, density: UiDensity, reducedMotion: boolean): number {
    if (reducedMotion) return Math.floor(baseMax * 0.35);
    if (density === 'compact') return Math.floor(baseMax * 0.45);
    return baseMax;
  }

  static heatmapStride(density: UiDensity): number {
    return density === 'compact' ? 2 : 1;
  }

  static wasmSampleThrottle(density: UiDensity): number {
    /* 每 N 帧做一次重型 WASM 采样合并（由 Scene 自主调用）。 */
    return density === 'compact' ? 2 : 1;
  }
}
