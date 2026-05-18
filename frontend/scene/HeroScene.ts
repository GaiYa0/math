import { BaseScene, type SceneHostContext } from './BaseScene.js';
import { BackgroundField } from '../render/effects/BackgroundField.js';
import { ParticleSystem } from '../render/effects/ParticleSystem.js';
import { GlowEffect } from '../render/effects/GlowEffect.js';
import { CurveObject } from '../render/objects/CurveObject.js';
import { GridRenderer } from '../render/math/GridRenderer.js';
import { CurveRenderer } from '../render/math/CurveRenderer.js';
import { SCENE_IDS } from '../scripts/config.js';
import { ParticleOptimizer } from '../optimization/ParticleOptimizer.js';

const MIN_VIEW_PX = 64;

/** Hero：虚拟滚动驱动的粒子场 + 曲线演示（无 HTML 幕语层）。 */
export class HeroScene extends BaseScene {
  private readonly bg = new BackgroundField();
  private readonly particles = new ParticleSystem();
  private readonly curve = new CurveObject();
  private readonly grid = new GridRenderer();
  private readonly curves = new CurveRenderer();
  private dashPhase = 0;
  private lastSeedW = 0;
  private lastSeedH = 0;

  constructor(host: SceneHostContext) {
    super(host);
  }

  private metricsReady(m: { cssW: number; cssH: number }): boolean {
    return m.cssW >= MIN_VIEW_PX && m.cssH >= MIN_VIEW_PX;
  }

  private seedParticlesAndDemo(m: { cssW: number; cssH: number }): void {
    if (!this.metricsReady(m)) return;
    this.particles.seedField(m.cssW, m.cssH);
    if (!this.host.wasm) {
      this.curve.seedDemoPolyline(m);
    }
    this.lastSeedW = m.cssW;
    this.lastSeedH = m.cssH;
  }

  override init(): void {
    const m = this.host.render.metrics();
    this.seedParticlesAndDemo(m);
  }

  override onEnter(): void {
    this.host.render.configurePointerTargets({ graph: false, interaction: false });
    const m = this.host.render.metrics();
    this.seedParticlesAndDemo(m);
  }

  override onExit(): void {}

  override update(dt: number): void {
    this.bg.advance(dt);
    const rm = this.host.state.get().animation.reducedMotion;
    const m = this.host.render.metrics();
    const wasm = this.host.wasm;
    const samples = this.host.state.get().curve.sampleCount;
    const dens = this.host.state.get().ui.density;
    if (wasm && this.host.perf.compute.allowFullWasmResample(dens)) {
      this.curve.syncFromWasm(wasm, samples, m);
    }
    this.dashPhase += dt * 18;
    if (rm) {
      this.host.ui.reportParticles(0);
      return;
    }

    if (!this.metricsReady(m)) {
      this.host.ui.reportParticles(0);
      return;
    }

    if (m.cssW !== this.lastSeedW || m.cssH !== this.lastSeedH) {
      this.seedParticlesAndDemo(m);
    }

    const maxP = ParticleOptimizer.effectiveMax(ParticleSystem.MAX, dens, rm);

    const scr = this.host.state.get().scroll;
    const heroBoost =
      this.host.state.get().currentSceneId === SCENE_IDS.hero ? 1 + scr.segmentLocal * 0.72 : 1;
    const compactGain = dens === 'compact' ? 0.62 : 1;

    this.particles.step(dt, m.cssW, m.cssH, this.curve, rm, heroBoost * compactGain, maxP);
    this.host.ui.reportParticles(maxP);

    this.host.perf.dirty.submitGraphBBox(this.curve.computeCssBounds(m.cssW, m.cssH));
  }

  override render(): void {
    const m = this.host.render.metrics();
    const bgCtx = this.host.render.layer('background').ctx;
    const graphCtx = this.host.render.layer('graph').ctx;
    const fxCtx = this.host.render.layer('effects').ctx;

    const scr = this.host.state.get().scroll;

    this.bg.render(bgCtx, m.cssW, m.cssH);

    const gt = this.host.state.get().animation.globalTime;
    graphCtx.save();
    this.grid.render(graphCtx, m.cssW, m.cssH, gt * 0.06 + scr.segmentLocal * 0.4);
    if (this.curve.sampleCount >= 2) {
      GlowEffect.strokePath(graphCtx, 'rgba(96,210,255,0.22)', 5, 22, (c) => {
        this.curves.smoothStroke(c, this.curve, 'rgba(140,228,255,0.42)', 2.6, this.dashPhase);
      });
      this.curves.smoothStroke(graphCtx, this.curve, 'rgba(196,248,255,0.92)', 2.05, this.dashPhase);
    }
    graphCtx.restore();

    if (
      !this.host.state.get().animation.reducedMotion &&
      this.metricsReady(m)
    ) {
      const dens = this.host.state.get().ui.density;
      const maxP = ParticleOptimizer.effectiveMax(
        ParticleSystem.MAX,
        dens,
        this.host.state.get().animation.reducedMotion,
      );
      fxCtx.save();
      this.particles.render(fxCtx, maxP);
      fxCtx.restore();
    }
  }
}
