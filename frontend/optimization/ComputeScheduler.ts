import type { UiDensity } from '../state/AppState.js';

/**
 * 计算任务交错：热力 / 曲率 / Frenet 分相更新，减轻单帧峰值。
 */
export class ComputeScheduler {
  private frame = 0;

  nextFrame(): void {
    this.frame++;
  }

  allowHeatmap(density: UiDensity, reducedMotion: boolean): boolean {
    if (reducedMotion) return this.frame % 3 !== 0;
    if (density === 'compact') return this.frame % 2 === 0;
    return true;
  }

  allowFullWasmResample(density: UiDensity): boolean {
    if (density === 'compact') return this.frame % 2 === 0;
    return true;
  }
}
