import type { StateManager } from '../../core/StateManager.js';
import { SpringScalar } from '../../animation/MotionController.js';

/**
 * 虚拟滚动核：wheel/touch → 目标位移 → 阻尼跟随（禁止 scrollTop 直连）。
 */
export class ScrollManager {
  /** 像素空间虚拟位移（非 DOM scroll）。 */
  private position = 0;
  private target = 0;
  private prevPosition = 0;
  /** 视口倍数：旅程长度 ≈ (multiplier-1) 屏高。 */
  private multiplier = 6;
  private readonly smooth = new SpringScalar(92, 26);

  /** wheel 高频累积，帧内一次性消化（降低回调风暴）。 */
  private pendingWheel = 0;

  constructor(private readonly state: StateManager) {
    this.smooth.snap(0);
  }

  getScrollRange(cssH: number): number {
    return Math.max(1, cssH * (this.multiplier - 1));
  }

  ingestWheel(deltaY: number): void {
    this.pendingWheel += deltaY;
  }

  /** @returns 归一化全局进度 [0,1] */
  getProgress(cssH: number): number {
    const range = this.getScrollRange(cssH);
    return Math.min(1, Math.max(0, this.position / range));
  }

  setTargetProgress(p: number, cssH: number): void {
    const range = this.getScrollRange(cssH);
    this.target = Math.min(range, Math.max(0, p * range));
    this.smooth.target = this.target;
  }

  /** UI 点击跳转幕：弹簧瞬时对齐，避免穿过中间段。 */
  snapToProgress(p: number, cssH: number): void {
    const range = this.getScrollRange(cssH);
    const px = Math.min(range, Math.max(0, p * range));
    this.target = px;
    this.smooth.snap(px);
    this.position = px;
    this.prevPosition = px;
    const progress = this.getProgress(cssH);
    this.state.patch((s) => {
      s.scroll.progress = progress;
      s.scroll.velocity = 0;
      s.scroll.direction = 0;
    });
  }

  tick(dt: number, cssH: number): void {
    const range = this.getScrollRange(cssH);
    if (this.pendingWheel !== 0) {
      const sens = 1.35;
      this.target = Math.min(range, Math.max(0, this.target + this.pendingWheel * sens));
      this.pendingWheel = 0;
    }
    this.smooth.target = this.target;
    this.smooth.tick(dt);
    this.position = Math.min(range, Math.max(0, this.smooth.x));

    const vel = (this.position - this.prevPosition) / Math.max(1e-6, dt);
    this.prevPosition = this.position;
    const velNorm = vel / Math.max(1, range);
    const dir: -1 | 0 | 1 = velNorm > 1e-5 ? 1 : velNorm < -1e-5 ? -1 : 0;
    const progress = this.getProgress(cssH);

    this.state.patch((s) => {
      s.scroll.progress = progress;
      s.scroll.velocity = velNorm;
      s.scroll.direction = dir;
    });
  }

  /** SceneNavigator / Timeline 写入段索引后由上层补丁 segmentLocal。 */
  patchSegment(meta: { segmentIndex: number; segmentLocal: number }): void {
    this.state.patch((s) => {
      s.scroll.segmentIndex = meta.segmentIndex;
      s.scroll.segmentLocal = meta.segmentLocal;
    });
  }
}
