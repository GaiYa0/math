import { Easing } from './Easing.js';

/**
 * 阻尼振荡近似弹簧（半隐式欧拉）；可用于拖拽惯性 / 相机动画。
 */
export class SpringScalar {
  x = 0;
  v = 0;
  /** 目标值 */
  target = 0;
  constructor(
    readonly stiffness: number,
    readonly damping: number,
  ) {}

  snap(to: number): void {
    this.x = to;
    this.v = 0;
    this.target = to;
  }

  tick(dt: number): void {
    const a = (this.target - this.x) * this.stiffness - this.v * this.damping;
    this.v += a * dt;
    this.x += this.v * dt;
  }
}

/** 二维弹簧 —— pan / pinch 焦点平滑。 */
export class SpringVec2 {
  readonly xSpring = new SpringScalar(210, 24);
  readonly ySpring = new SpringScalar(210, 24);

  setTarget(x: number, y: number): void {
    this.xSpring.target = x;
    this.ySpring.target = y;
  }

  snap(x: number, y: number): void {
    this.xSpring.snap(x);
    this.ySpring.snap(y);
  }

  tick(dt: number): void {
    this.xSpring.tick(dt);
    this.ySpring.tick(dt);
  }

  x(): number {
    return this.xSpring.x;
  }

  y(): number {
    return this.ySpring.x;
  }
}

/** 轻量惯性：释放拖拽后继续衰减到静止。 */
export class InertialDamper {
  value = 0;
  v = 0;

  kick(deltaV: number): void {
    this.v += deltaV;
  }

  tick(dt: number, friction = 7.2): void {
    this.value += this.v * dt;
    this.v *= Math.exp(-friction * dt);
    if (Math.abs(this.v) < 1e-5) this.v = 0;
  }
}

/** MotionFacade：对外暴露统一的阻尼映射接口（缩放因子）。 */
export class MotionController {
  dampFactor(dt: number, stiffness01 = 0.72): number {
    return Easing.clamp01(1 - Math.exp(-stiffness01 * 12 * dt));
  }
}
