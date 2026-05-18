/**
 * 时间轴 / motion 偏好（与滚动叙事稍后对齐）。
 */
export interface AnimationSnapshot {
  /** 单调时钟（秒）。 */
  globalTime: number;
  /** prefers-reduced-motion 镜像。 */
  reducedMotion: boolean;
  /** 叙事 / 动画速率倍率（ParameterPanel 绑定）。 */
  speed: number;
}

export function createAnimationSnapshot(): AnimationSnapshot {
  return {
    globalTime: 0,
    reducedMotion:
      typeof matchMedia !== 'undefined' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches,
    speed: 1,
  };
}
