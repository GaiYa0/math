import { Camera2D } from './Camera2D.js';
import { SpringScalar, SpringVec2 } from '../../animation/MotionController.js';

/** 相机 cinematic：滚动相位 / Scene 聚焦 / pinch 变焦汇合。 */
export class CameraController {
  readonly cam = new Camera2D();
  private readonly pan = new SpringVec2();
  private readonly zoomSpring = new SpringScalar(38, 16);

  constructor() {
    this.zoomSpring.snap(1);
    this.pan.snap(0, 0);
  }

  /**
   * @param focusCss 希望对齐到视口中心的 CSS 点（例如曲线质心）。
   */
  tick(
    dt: number,
    scrollProgress: number,
    segmentLocal: number,
    sceneId: string,
    focusCss: { x: number; y: number } | null,
    cssW: number,
    cssH: number,
    pinchZoomTarget: number,
    panGain = 1,
  ): void {
    void scrollProgress;
    void sceneId;
    const cx = cssW * 0.5;
    const cy = cssH * 0.5;

    let tx = (segmentLocal - 0.5) * -cssW * 0.08 * panGain;
    let ty = (segmentLocal - 0.5) * -cssH * 0.06 * panGain;
    if (focusCss) {
      tx += cx - focusCss.x;
      ty += cy - focusCss.y;
      tx *= 0.35;
      ty *= 0.35;
    }

    this.pan.setTarget(tx, ty);
    this.pan.tick(dt);
    this.cam.x = this.pan.x();
    this.cam.y = this.pan.y();

    const baseZoom = 1 + segmentLocal * 0.06;
    this.zoomSpring.target = Math.min(this.cam.maxZoom, Math.max(this.cam.minZoom, baseZoom * pinchZoomTarget));
    this.zoomSpring.tick(dt);
    this.cam.zoom = this.zoomSpring.x;
    this.cam.clampZoom();
  }

  /** CSS transform 语句片段（不含 perspective）。 */
  stageTransform(): string {
    return `translate3d(${this.cam.x}px, ${this.cam.y}px, 0) scale(${this.cam.zoom})`;
  }
}
