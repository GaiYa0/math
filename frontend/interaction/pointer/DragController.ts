import { SpringVec2 } from '../../animation/MotionController.js';

export interface DragPickResult {
  id: number;
}

/**
 * 控制点拖拽：命中 + 平滑追随 + 惯性近似（输出仍由 Scene 写 WASM）。
 */
export class DragController {
  private readonly tip = new SpringVec2();
  activeId: number | null = null;

  begin(px: number, py: number, pick: DragPickResult | null): void {
    this.activeId = pick?.id ?? null;
    this.tip.snap(px, py);
  }

  move(px: number, py: number, dt: number): void {
    void dt;
    this.tip.setTarget(px, py);
    this.tip.tick(1 / 120);
  }

  smoothed(): { x: number; y: number } {
    return { x: this.tip.x(), y: this.tip.y() };
  }

  end(): void {
    this.activeId = null;
    this.tip.snap(0, 0);
  }
}
