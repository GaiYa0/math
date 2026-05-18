/**
 * 触控手势：pinch → zoom 目标倍数；pan → 追加滚动增量。
 */
export class GestureController {
  pinchZoom = 1;
  private d0: number | null = null;

  onPinchStart(distance: number): void {
    this.d0 = Math.max(24, distance);
  }

  onPinchMove(distance: number): void {
    if (this.d0 === null) return;
    const ratio = Math.max(0.35, Math.min(3.5, distance / this.d0));
    this.pinchZoom = Math.max(0.75, Math.min(1.45, ratio));
  }

  onPinchEnd(): void {
    this.d0 = null;
    this.pinchZoom = 1;
  }

  static distance(a: PointerEvent, b: PointerEvent): number {
    const dx = a.clientX - b.clientX;
    const dy = a.clientY - b.clientY;
    return Math.hypot(dx, dy);
  }
}
