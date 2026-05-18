/**
 * rAF 帧质量监控：FPS EMA、帧时、掉帧与尖峰检测。
 */
export class FPSMonitor {
  private fpsEma = 0;
  private frameMsEma = 0;
  private droppedFrames = 0;
  private spikes = 0;
  private frames = 0;

  /** @param spikeMs 视为渲染尖峰的阈值（ms） */
  constructor(
    private readonly budgetMs = 16.67,
    private readonly spikeMs = 26,
  ) {}

  record(frameMs: number, instFps: number): void {
    this.frames++;
    if (frameMs > (1000 / 45)) this.droppedFrames++;
    if (frameMs >= this.spikeMs) this.spikes++;

    this.frameMsEma =
      this.frameMsEma === 0 ? frameMs : this.frameMsEma * 0.92 + frameMs * 0.08;
    this.fpsEma = this.fpsEma === 0 ? instFps : this.fpsEma * 0.9 + instFps * 0.1;
  }

  snapshot(): {
    fpsEma: number;
    frameMsEma: number;
    droppedFrames: number;
    spikes: number;
    framesTotal: number;
    withinBudgetRatio: number;
  } {
    const within = this.frameMsEma <= this.budgetMs + 0.01 ? 1 : this.budgetMs / Math.max(this.frameMsEma, 1e-6);
    return {
      fpsEma: this.fpsEma,
      frameMsEma: this.frameMsEma,
      droppedFrames: this.droppedFrames,
      spikes: this.spikes,
      framesTotal: this.frames,
      withinBudgetRatio: Math.min(1, within),
    };
  }

  resetSession(): void {
    this.droppedFrames = 0;
    this.spikes = 0;
    this.frames = 0;
  }
}
