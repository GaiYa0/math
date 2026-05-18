/**
 * 256 阶 LUT：冷色（低 κ）→ 暖色（高 κ），数据可被热力管线批量取样。
 */
export class GradientMap {
  /** `#RRGGBB` 预烘焙 LUT（GPU-friendly-ish：常量调色板纹理占位）。 */
  readonly lutRgbHex = new Array<string>(256);

  constructor() {
    for (let i = 0; i < 256; i++) {
      const u = i / 255;
      this.lutRgbHex[i] = GradientMap.sampleCoolWarm(u);
    }
  }

  /** `u ∈ [0,1]` */
  sample(u: number): string {
    const x = Math.max(0, Math.min(1, u));
    const idx = (x * 255.999) | 0;
    return this.lutRgbHex[idx]!;
  }

  /** RGB 线性混合（用于渐变画笔填充）。 */
  static sampleCoolWarm(u: number): string {
    const t = Math.max(0, Math.min(1, u));
    const c0 = [17, 35, 68]; // #112344 深蓝
    const c1 = [116, 86, 255]; // #7456ff 紫色科技
    const c2 = [255, 120, 86]; // #ff7856 暖珊瑚
    const mid = t < 0.5 ? t / 0.5 : (t - 0.5) / 0.5;
    const a = t < 0.5 ? c0 : c1;
    const b = t < 0.5 ? c1 : c2;
    const r = (a[0]! + (b[0]! - a[0]!) * mid) | 0;
    const g = (a[1]! + (b[1]! - a[1]!) * mid) | 0;
    const bl = (a[2]! + (b[2]! - a[2]!) * mid) | 0;
    return `#${GradientMap.hex(r)}${GradientMap.hex(g)}${GradientMap.hex(bl)}`;
  }

  private static hex(v: number): string {
    return v.toString(16).padStart(2, '0');
  }
}
