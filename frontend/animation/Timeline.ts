import type { KeyframeTrack } from './KeyframeTrack.js';

/**
 * 多轨道叙事时间轴：可暂停 / seek / timeScale；供滚动相位与环境动画共用。
 */
export class Timeline {
  /** 逻辑时钟 ∈ [0, duration]。 */
  time = 0;
  duration = 1;
  paused = false;
  /** >1 加速预览；<1 慢放。 */
  timeScale = 1;
  readonly scalarTracks: KeyframeTrack[] = [];

  seek(seconds: number): void {
    this.time = Math.max(0, Math.min(this.duration, seconds));
  }

  seekNormalized(u: number): void {
    this.time = Math.max(0, Math.min(1, u)) * this.duration;
  }

  tick(dt: number): void {
    if (this.paused || this.duration <= 1e-9) return;
    this.time += dt * this.timeScale;
    if (this.time > this.duration) this.time %= this.duration;
    if (this.time < 0) this.time = 0;
  }

  /** @returns [0,1] */
  progress(): number {
    return Math.min(1, Math.max(0, this.time / this.duration));
  }
}
