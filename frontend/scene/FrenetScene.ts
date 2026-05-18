import { BaseScene, type SceneHostContext } from './BaseScene.js';
import { CurveObject } from '../render/objects/CurveObject.js';
import { GridRenderer } from '../render/math/GridRenderer.js';
import { CurveRenderer } from '../render/math/CurveRenderer.js';
import { FrenetRenderer } from '../render/math/FrenetRenderer.js';
import { VectorObject } from '../render/objects/VectorObject.js';
import { TrailEffect } from '../render/effects/TrailEffect.js';
import { GlowEffect } from '../render/effects/GlowEffect.js';
import { summarizeCurveObject } from '../ui/hud/curveTelemetry.js';

/** Frenet：T/N 动态标架 + 沿参数运动的轨迹衰减。 */
export class FrenetScene extends BaseScene {
  private readonly curve = new CurveObject();
  private readonly grid = new GridRenderer();
  private readonly curves = new CurveRenderer();
  private readonly fren = new FrenetRenderer();
  private readonly tangentVec = new VectorObject();
  private readonly normalVec = new VectorObject();
  private readonly trail = new TrailEffect(320);
  private dashPhase = 0;
  private oscPhase = 0;

  constructor(host: SceneHostContext) {
    super(host);
  }

  override init(): void {
    if (!this.host.wasm) {
      this.curve.seedDemoPolyline(this.host.render.metrics());
    }
  }

  override onEnter(): void {
    this.host.render.configurePointerTargets({ graph: true, interaction: false });
    this.trail.reset();
  }

  override update(dt: number): void {
    this.dashPhase += dt * 12;
    this.oscPhase += dt * 2.1;
    const wasm = this.host.wasm;
    const m = this.host.render.metrics();
    const samples = this.host.state.get().curve.sampleCount;
    const dens = this.host.state.get().ui.density;
    if (wasm && this.host.perf.compute.allowFullWasmResample(dens)) {
      this.curve.syncFromWasm(wasm, samples, m);
      this.host.ui.feedCurveTelemetry(summarizeCurveObject(this.curve, wasm.curveRevision()));
    } else if (!wasm && this.curve.sampleCount >= 2) {
      this.host.ui.feedCurveTelemetry(summarizeCurveObject(this.curve, 0n));
    } else if (wasm) {
      this.host.ui.feedCurveTelemetry(summarizeCurveObject(this.curve, wasm.curveRevision()));
    }

    this.host.perf.dirty.submitGraphBBox(this.curve.computeCssBounds(m.cssW, m.cssH));

    const t = this.host.state.get().animation.globalTime * 0.22;
    const wrapped = t % 1;
    const n = this.curve.sampleCount;
    if (n >= 2) {
      const idx = Math.min(n - 1, Math.max(0, Math.floor(wrapped * (n - 1))));
      const ix = idx * 2;
      this.trail.push(this.curve.xyCss[ix]!, this.curve.xyCss[ix + 1]!);
    }
  }

  override render(alpha: number): void {
    const m = this.host.render.metrics();
    const ctx = this.host.render.layer('graph').ctx;
    const gt = this.host.state.get().animation.globalTime;

    this.grid.render(ctx, m.cssW, m.cssH, gt * 0.09);

    if (this.curve.sampleCount >= 2) {
      GlowEffect.strokePath(ctx, 'rgba(120,200,255,0.18)', 5, 20, (c) => {
        this.curves.smoothStroke(c, this.curve, 'rgba(180,230,255,0.4)', 2.6, this.dashPhase);
      });
      this.curves.smoothStroke(ctx, this.curve, 'rgba(228,236,255,0.94)', 2.0, this.dashPhase);

      this.fren.renderTrailOsculant(ctx, this.curve, 5, this.oscPhase);

      const t = (gt * 0.22 + alpha * 0.02) % 1;
      const n = this.curve.sampleCount;
      const idx = Math.min(n - 1, Math.max(0, Math.floor(t * (n - 1))));

      this.fren.renderFrameAtIndex(
        ctx,
        this.curve,
        idx,
        56,
        44,
        this.tangentVec,
        this.normalVec,
        alpha,
      );

      const lw = 1.6 + Math.abs(this.host.state.get().scroll.velocity) * 24 + this.host.state.get().scroll.segmentLocal * 1.2;
      this.trail.render(ctx, 'rgba(140,210,255,0.35)', lw);
    }
  }
}
