import { Easing } from './Easing.js';

export interface Keyframe<T> {
  t: number;
  value: T;
}

function sampleKeyframes(xs: readonly Keyframe<number>[], t: number): number {
  if (xs.length === 0) return 0;
  if (xs.length === 1) return xs[0]!.value;
  const tt = Easing.clamp01(t);
  let i = 0;
  for (; i < xs.length - 1; i++) {
    if (tt <= xs[i + 1]!.t) break;
  }
  const a = xs[i]!;
  const b = xs[Math.min(i + 1, xs.length - 1)]!;
  const span = Math.max(1e-9, b.t - a.t);
  const u = Easing.clamp01((tt - a.t) / span);
  return a.value + (b.value - a.value) * u;
}

/**
 * 标量关键帧轨道 —— opacity / scale / scroll-sync。
 */
export class KeyframeTrack {
  readonly frames: Keyframe<number>[] = [];

  /** @returns 采样结果（超出末尾钳制到最后帧）。 */
  sample(time01: number): number {
    if (this.frames.length === 0) return 0;
    if (time01 <= this.frames[0]!.t) return this.frames[0]!.value;
    if (time01 >= this.frames[this.frames.length - 1]!.t) {
      return this.frames[this.frames.length - 1]!.value;
    }
    return sampleKeyframes(this.frames, time01);
  }
}

/** RGBA 颜色线性插值（返回 css rgba 字符串）。 */
export function sampleColorKeyframes(
  frames: readonly Keyframe<[number, number, number, number]>[],
  t: number,
): string {
  const tt = Easing.clamp01(t);
  if (frames.length === 0) return 'rgba(0,0,0,0)';
  if (frames.length === 1) {
    const [r, g, b, a] = frames[0]!.value;
    return `rgba(${r | 0},${g | 0},${b | 0},${a})`;
  }
  let i = 0;
  for (; i < frames.length - 1; i++) {
    if (tt <= frames[i + 1]!.t) break;
  }
  const a = frames[i]!;
  const b = frames[Math.min(i + 1, frames.length - 1)]!;
  const span = Math.max(1e-9, b.t - a.t);
  const u = Easing.clamp01((tt - a.t) / span);
  const m = (
    ka: [number, number, number, number],
    kb: [number, number, number, number],
    k: number,
  ): [number, number, number, number] => [
    ka[0]! + (kb[0]! - ka[0]!) * k,
    ka[1]! + (kb[1]! - ka[1]!) * k,
    ka[2]! + (kb[2]! - ka[2]!) * k,
    ka[3]! + (kb[3]! - ka[3]!) * k,
  ];
  const c = m(a.value, b.value, u);
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3]})`;
}
