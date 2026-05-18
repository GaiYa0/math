/**
 * 关键帧与时间映射常用插值（纯函数，无分配）。
 */
export const Easing = {
  linear(t: number): number {
    return t;
  },
  clamp01(t: number): number {
    return Math.min(1, Math.max(0, t));
  },
  smoothstep(t: number): number {
    const x = Easing.clamp01(t);
    return x * x * (3 - 2 * x);
  },
  easeOutCubic(t: number): number {
    const u = 1 - Easing.clamp01(t);
    return 1 - u * u * u;
  },
  easeInOutCubic(t: number): number {
    const x = Easing.clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  },
};
