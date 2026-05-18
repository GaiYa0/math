import { BaseScene, type SceneHostContext } from './BaseScene.js';
import { CurveObject } from '../render/objects/CurveObject.js';
import { CurvatureHeatmap } from '../render/heatmap/CurvatureHeatmap.js';
import { GridRenderer } from '../render/math/GridRenderer.js';
import { CurveRenderer } from '../render/math/CurveRenderer.js';
import { CurvatureRenderer } from '../render/math/CurvatureRenderer.js';
import { summarizeCurveObject } from '../ui/hud/curveTelemetry.js';

/** κ 专题：热力ribbon + 法向指示 + 密切圆草图。 */
export class CurvatureScene extends BaseScene {
  private readonly curve = new CurveObject();
  private readonly heat = new CurvatureHeatmap();
  private readonly grid = new GridRenderer();
  private readonly curves = new CurveRenderer();
  private readonly kappaVis = new CurvatureRenderer();
  private dashPhase = 0;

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
  }

  override update(dt: number): void {
    const vel = Math.abs(this.host.state.get().scroll.velocity);
    this.dashPhase += dt * (14 + vel * 180);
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
  }

  override render(): void {
    const m = this.host.render.metrics();
    const ctx = this.host.render.layer('graph').ctx;
    const t = this.host.state.get().animation.globalTime;
    const loc = this.host.state.get().scroll.segmentLocal;
    this.grid.render(ctx, m.cssW, m.cssH, t * 0.08 + loc * 0.55);
    const heatI = this.host.state.get().ui.heatIntensity;
    const snap = this.host.state.get();
    const heatOk = this.host.perf.compute.allowHeatmap(snap.ui.density, snap.animation.reducedMotion);
    if (this.curve.sampleCount >= 2) {
      ctx.save();
      ctx.globalAlpha = heatI;
      if (heatOk) {
        this.heat.renderRibbon(ctx, this.curve);
        this.heat.renderFine(ctx, this.curve);
      }
      ctx.restore();
      this.curves.smoothStroke(ctx, this.curve, 'rgba(232,252,255,0.96)', 2.25, this.dashPhase);
      this.kappaVis.renderDirections(ctx, this.curve, this.heat.gradient, 6, 42);
      this.kappaVis.renderOsculatingCircles(ctx, this.curve, this.heat.gradient, 14);
    }
  }
}
