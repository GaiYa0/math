import type { CssViewportMetrics } from '../../render/canvas/HiDPIRenderer.js';

/**
 * 多层 Canvas 视差：由滚动速度与段内相位驱动小幅 translate3d。
 */
export class ParallaxSystem {
  private velSmooth = 0;
  private phase = 0;

  tick(dt: number, scrollVelocityNorm: number, segmentLocal: number): void {
    this.phase += dt * (0.35 + Math.abs(scrollVelocityNorm) * 2.4);
    this.velSmooth += (scrollVelocityNorm - this.velSmooth) * this.damp(dt);
    void segmentLocal;
  }

  private damp(dt: number): number {
    return 1 - Math.exp(-10 * dt);
  }

  /** 输出各层像素偏移（乘以 metrics 宽度保持尺度一致）。 */
  layerOffsets(metrics: CssViewportMetrics): Partial<
    Record<
      'background' | 'graph' | 'interaction' | 'effects' | 'debug',
      { x: number; y: number }
    >
  > {
    const w = metrics.cssW;
    const s = this.velSmooth * w * 0.06;
    const bob = Math.sin(this.phase) * 6;
    return {
      background: { x: s * 0.35 + bob * 0.2, y: bob * 0.35 },
      graph: { x: s * 0.18 + bob * 0.1, y: bob * 0.15 },
      interaction: { x: s * 0.08, y: bob * 0.08 },
      effects: { x: s * 0.42 + bob * 0.25, y: bob * 0.22 },
    };
  }
}
