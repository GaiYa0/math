import { Easing } from '../../animation/Easing.js';

export type TriggerPhase = 'before' | 'inside' | 'after';

/**
 * 叙事触发器：支持 enter / leave / progress / reverse / replay。
 */
export class ScrollTrigger {
  phase: TriggerPhase = 'before';
  /** 进入段内后是否已触发过 progress 重置（用于 replay）。 */
  private armed = true;

  constructor(
    readonly id: string,
    readonly start: number,
    readonly end: number,
    readonly callbacks: {
      onEnter?: () => void;
      onLeave?: (dir: -1 | 1) => void;
      onProgress?: (t: number, dir: -1 | 0 | 1) => void;
    } = {},
  ) {}

  /** @param progress 全局归一化进度 [0,1] */
  update(progress: number, velocitySign: -1 | 0 | 1): void {
    const u = Easing.clamp01(progress);
    const inside = u >= this.start && u <= this.end;
    const dir: -1 | 1 = velocitySign < 0 ? -1 : 1;

    if (inside) {
      const local = Easing.clamp01((u - this.start) / Math.max(1e-9, this.end - this.start));
      if (this.phase !== 'inside') {
        if (this.phase === 'after' && velocitySign < 0) {
          this.callbacks.onEnter?.();
        } else if (this.phase === 'before' && velocitySign >= 0) {
          this.callbacks.onEnter?.();
        } else {
          this.callbacks.onEnter?.();
        }
        this.phase = 'inside';
        this.armed = true;
      }
      if (this.armed) {
        this.callbacks.onProgress?.(local, velocitySign);
      }
    } else {
      if (this.phase === 'inside') {
        const leavingForward = u > this.end;
        this.callbacks.onLeave?.(leavingForward ? 1 : -1);
        this.phase = leavingForward ? 'after' : 'before';
        if (!leavingForward) this.armReplay();
      }
      this.phase = u < this.start ? 'before' : 'after';
    }
  }

  /** 允许下一次进入再次触发完整 progress 曲线（reverse + replay）。 */
  armReplay(): void {
    this.armed = true;
  }

  resetPhase(): void {
    this.phase = 'before';
    this.armed = true;
  }
}
