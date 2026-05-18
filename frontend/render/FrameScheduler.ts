export interface FrameStats {
  fps: number;
  frameMs: number;
  framesTotal: number;
  updatesExecuted: number;
}

export interface FrameTick {
  dt: number;
  alpha: number;
  fixedSteps: number;
  stats: FrameStats;
}

/**
 * rAF 调度：delta、固定子步累计、FPS EMA、批量更新计数。
 */
export class FrameScheduler {
  readonly fixedDt: number;
  private accumulator = 0;
  private rafId: number | undefined;
  private running = false;
  private lastTsMs = 0;
  private frames = 0;
  private fpsEma = 0;
  private readonly maxFrameMs: number;

  constructor(opts?: { fixedDt?: number; maxFps?: number }) {
    this.fixedDt = opts?.fixedDt ?? 1 / 120;
    this.maxFrameMs = opts?.maxFps ? 1000 / opts.maxFps : 250;
  }

  start(onFrame: (t: FrameTick) => void): void {
    if (this.running) return;
    this.running = true;
    this.lastTsMs = 0;
    this.accumulator = 0;

    const loop = (ts: number) => {
      if (!this.running) return;
      if (this.lastTsMs === 0) this.lastTsMs = ts;
      let dt = (ts - this.lastTsMs) / 1000;
      this.lastTsMs = ts;

      dt = Math.min(dt, this.maxFrameMs / 1000, 0.25);

      this.accumulator += dt;
      let fixedSteps = 0;
      const cap = 8;
      while (this.accumulator >= this.fixedDt && fixedSteps < cap) {
        this.accumulator -= this.fixedDt;
        fixedSteps++;
      }
      const alpha = this.fixedDt > 0 ? this.accumulator / this.fixedDt : 1;

      const frameMs = dt * 1000;
      const instFps = frameMs > 1e-6 ? 1000 / frameMs : 0;
      this.fpsEma =
        this.fpsEma === 0 ? instFps : this.fpsEma * 0.9 + instFps * 0.1;
      this.frames++;

      onFrame({
        dt,
        alpha,
        fixedSteps,
        stats: {
          fps: this.fpsEma,
          frameMs,
          framesTotal: this.frames,
          updatesExecuted: fixedSteps,
        },
      });

      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  pause(): void {
    this.running = false;
    if (this.rafId !== undefined) cancelAnimationFrame(this.rafId);
    this.rafId = undefined;
  }

  stop(): void {
    this.pause();
    this.lastTsMs = 0;
    this.accumulator = 0;
  }
}
