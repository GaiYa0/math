/**
 * 渲染侧计数器：draw/clear/batch/粒子（由宿主帧回路写入）。
 */
export class RenderProfiler {
  drawCallsEstimate = 0;
  canvasClears = 0;
  particleCount = 0;
  batchesSubmitted = 0;

  beginFrame(): void {
    this.drawCallsEstimate = 0;
    this.batchesSubmitted = 0;
  }

  /** 与 Canvas 层数与场景复杂度对齐的粗估计。 */
  estimateFromLayers(layerCount: number, sceneWeight: number): void {
    this.drawCallsEstimate = Math.round(layerCount * (12 + sceneWeight * 24));
  }

  recordClear(): void {
    this.canvasClears++;
  }

  setParticles(n: number): void {
    this.particleCount = n;
  }

  addBatch(): void {
    this.batchesSubmitted++;
  }

  snapshot(): {
    drawCallsEstimate: number;
    canvasClears: number;
    particleCount: number;
    batchesSubmitted: number;
  } {
    return {
      drawCallsEstimate: this.drawCallsEstimate,
      canvasClears: this.canvasClears,
      particleCount: this.particleCount,
      batchesSubmitted: this.batchesSubmitted,
    };
  }
}
