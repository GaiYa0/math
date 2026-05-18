import type { CurveObject } from '../objects/CurveObject.js';

/**
 * GPU友好-ish：结构化向量场的粒子池；曲线吸附 + κ 调制亮度。
 */
export class ParticleSystem {
  static readonly MAX = 768;

  readonly px = new Float32Array(ParticleSystem.MAX);
  readonly py = new Float32Array(ParticleSystem.MAX);
  readonly vx = new Float32Array(ParticleSystem.MAX);
  readonly vy = new Float32Array(ParticleSystem.MAX);
  readonly hue = new Float32Array(ParticleSystem.MAX);

  constructor() {
    const w = typeof window !== 'undefined' ? Math.max(320, window.innerWidth || 800) : 800;
    const h = typeof window !== 'undefined' ? Math.max(240, window.innerHeight || 600) : 600;
    this.seedField(w, h);
  }

  seedField(cssW: number, cssH: number): void {
    for (let i = 0; i < ParticleSystem.MAX; i++) {
      this.px[i] = Math.random() * cssW;
      this.py[i] = Math.random() * cssH;
      this.vx[i] = (Math.random() - 0.5) * 26;
      this.vy[i] = (Math.random() - 0.5) * 26;
      this.hue[i] = Math.random();
    }
  }

  private nearestCurveTangent(curve: CurveObject | null, x: number, y: number): {
    tx: number;
    ty: number;
    k: number;
  } {
    if (!curve || curve.sampleCount < 4) {
      return { tx: 1, ty: 0, k: 0 };
    }
    const xy = curve.xyCss;
    const n = curve.sampleCount;
    let best = 1e18;
    let bx = 1;
    let by = 0;
    let bk = 0;
    const stride = Math.max(1, Math.floor(n / 96));
    for (let i = 0; i < n; i += stride) {
      const ix = i * 2;
      const cx = xy[ix]!;
      const cy = xy[ix + 1]!;
      const dx = x - cx;
      const dy = y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < best) {
        best = d2;
        bx = curve.tangentsCss[ix]!;
        by = curve.tangentsCss[ix + 1]!;
        bk = Math.abs(curve.kappa[i]!);
      }
    }
    return { tx: bx, ty: by, k: bk };
  }

  step(
    dt: number,
    cssW: number,
    cssH: number,
    curve: CurveObject | null,
    reducedMotion: boolean,
    couplingGain = 1,
    activeCount = ParticleSystem.MAX,
  ): void {
    const n = Math.min(ParticleSystem.MAX, Math.max(0, Math.floor(activeCount)));
    const fieldPhase = performance.now() * 0.00035;
    const gx = Math.cos(fieldPhase) * 14;
    const gy = Math.sin(fieldPhase * 1.17) * 14;
    const coupling = reducedMotion ? 0.06 : 0.38 * couplingGain;

    for (let i = 0; i < n; i++) {
      let vx = this.vx[i]!;
      let vy = this.vy[i]!;
      const { tx, ty, k } = this.nearestCurveTangent(curve, this.px[i]!, this.py[i]!);
      const kt = Math.min(1, k * 240 + 1e-6);
      vx += gx * dt * 0.08 + tx * coupling * kt * dt * 52;
      vy += gy * dt * 0.08 + ty * coupling * kt * dt * 52;
      const damp = 0.995 - kt * 0.008;
      vx *= damp;
      vy *= damp;
      const speed = Math.hypot(vx, vy);
      const cap = 160 + kt * 220;
      if (speed > cap) {
        vx = (vx / speed) * cap;
        vy = (vy / speed) * cap;
      }
      let x = this.px[i]! + vx * dt;
      let y = this.py[i]! + vy * dt;
      if (x < 0 || x > cssW) vx *= -0.72;
      if (y < 0 || y > cssH) vy *= -0.72;
      x = Math.min(Math.max(x, 0), cssW);
      y = Math.min(Math.max(y, 0), cssH);
      this.px[i] = x;
      this.py[i] = y;
      this.vx[i] = vx;
      this.vy[i] = vy;
      this.hue[i] = this.hue[i]! * 0.985 + kt * 0.015;
    }
  }

  render(ctx: CanvasRenderingContext2D, activeCount = ParticleSystem.MAX): void {
    const n = Math.min(ParticleSystem.MAX, Math.max(0, Math.floor(activeCount)));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const k = this.hue[i]!;
      const r = 1.1 + k * 2.4;
      ctx.fillStyle = `rgba(${96 + k * 110},${185 + k * 40},${255},${0.12 + k * 0.22})`;
      ctx.beginPath();
      ctx.arc(this.px[i]!, this.py[i]!, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
