import { BaseScene, type SceneHostContext } from './BaseScene.js';
import { transformCssPointToWorld, transformWorldPointToCss } from './pathFit.js';
import { DEFAULT_FORMULA_WORLD_SCALE, sampleParametricWorldPolyline } from '../math/parametricEval.js';
import { WasmCurveDrivingKind } from '../wasm/WasmTypes.js';
import { CurveObject } from '../render/objects/CurveObject.js';
import { ControlPoint } from '../render/objects/ControlPoint.js';
import { CurvatureHeatmap } from '../render/heatmap/CurvatureHeatmap.js';
import { GridRenderer } from '../render/math/GridRenderer.js';
import { CurveRenderer } from '../render/math/CurveRenderer.js';
import { CurvatureRenderer } from '../render/math/CurvatureRenderer.js';
import { BezierRenderer } from '../render/math/BezierRenderer.js';
import { FrenetRenderer } from '../render/math/FrenetRenderer.js';
import { VectorObject } from '../render/objects/VectorObject.js';
import { GlowEffect } from '../render/effects/GlowEffect.js';
import { HoverController } from '../interaction/pointer/HoverController.js';
import { summarizeCurveObject } from '../ui/hud/curveTelemetry.js';

/** Bézier 实验区：控制点拖拽 → WASM 增量更新 → κ 热力 / Frenet / Casteljau 同步。 */
export class ExperimentScene extends BaseScene {
  private readonly curve = new CurveObject();
  private readonly heat = new CurvatureHeatmap();
  private readonly grid = new GridRenderer();
  private readonly curves = new CurveRenderer();
  private readonly kappaVis = new CurvatureRenderer();
  private readonly bez = new BezierRenderer();
  private readonly fren = new FrenetRenderer();
  private readonly tangentVec = new VectorObject();
  private readonly normalVec = new VectorObject();
  private readonly controls = [0, 1, 2, 3].map((i) => new ControlPoint(i, 10));
  /** 控制点 CSS 扁平缓冲，避免 render 路径分配。 */
  private readonly ctrlFlat = new Float64Array(8);
  private readonly hoverCtl = new HoverController();
  private dashPhase = 0;
  private casteljauT = 0;
  private dragIdx: number | null = null;
  private hoverIdx: number | null = null;
  /** Tooltip / HUD：最近一次指针屏幕坐标。 */
  private ptrClientX = 0;
  private ptrClientY = 0;
  /** WASM 控制点平面缓冲 → HUD Inspector（避免每帧分配）。 */
  private readonly ctrlWorldHud = new Float64Array(8);

  private boundDown: ((ev: PointerEvent) => void) | null = null;
  private boundMove: ((ev: PointerEvent) => void) | null = null;
  private boundUp: ((ev: PointerEvent) => void) | null = null;

  private offLearningDemo: (() => void) | null = null;
  private learningDemoTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(host: SceneHostContext) {
    super(host);
  }

  override init(): void {
    if (!this.host.wasm) {
      this.curve.seedDemoPolyline(this.host.render.metrics());
    }
  }

  private scheduleLearningDemo(presetId: string): void {
    if (this.learningDemoTimer !== null) clearTimeout(this.learningDemoTimer);
    this.learningDemoTimer = setTimeout(() => {
      this.learningDemoTimer = null;
      this.applyLearningDemoPreset(presetId);
    }, 96);
  }

  private applyLearningDemoPreset(presetId: string): void {
    if (presetId !== 'demo-circle-parametric') return;
    const wasm = this.host.wasm;
    if (!wasm) {
      this.host.state.patch((s) => {
        s.ui.paramFormulaHint = '自动演示需要 WASM 内核';
        s.ui.paramFormulaHintIsError = true;
      });
      return;
    }
    wasm.setCurveSampleCount(this.host.state.get().curve.sampleCount);
    const n = wasm.curveSampleCount();
    const sampled = sampleParametricWorldPolyline('\\cos t', '\\sin t', n, DEFAULT_FORMULA_WORLD_SCALE);
    if (!sampled.ok || !sampled.xy) {
      this.host.state.patch((s) => {
        s.ui.paramFormulaHint = sampled.ok === false ? sampled.error : '采样失败';
        s.ui.paramFormulaHintIsError = true;
      });
      return;
    }
    try {
      wasm.setCurveKind(WasmCurveDrivingKind.discreteHost);
      wasm.uploadDiscreteCurveInto(sampled.xy);
      this.host.state.patch((s) => {
        s.ui.curveDrivingMode = 'discrete';
        s.ui.paramFormulaHint = '学习轨道：已载入圆参数演示（离散 κ / 热力）';
        s.ui.paramFormulaHintIsError = false;
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.host.state.patch((s) => {
        s.ui.paramFormulaHint = `演示写入 WASM：${msg}`;
        s.ui.paramFormulaHintIsError = true;
      });
    }
  }

  override onEnter(): void {
    this.offLearningDemo = this.host.events.on('learning:demo-request', ({ presetId }) => {
      this.scheduleLearningDemo(presetId);
    });

    this.host.render.configurePointerTargets({ graph: true, interaction: true });
    const canvas = this.host.render.layer('interaction').canvas;

    const toCss = (ev: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const mm = this.host.render.metrics();
      const px = ((ev.clientX - r.left) / Math.max(1, r.width)) * mm.cssW;
      const py = ((ev.clientY - r.top) / Math.max(1, r.height)) * mm.cssH;
      return { px, py };
    };

    this.boundDown = (ev: PointerEvent) => {
      const wasm = this.host.wasm;
      const discrete = this.host.state.get().ui.curveDrivingMode === 'discrete';
      if (!wasm || discrete) return;
      const { px, py } = toCss(ev);
      for (let i = 0; i < this.controls.length; i++) {
        const cp = this.controls[i]!;
        if (cp.contains(px, py)) {
          this.dragIdx = i;
          cp.state = 'active';
          canvas.setPointerCapture(ev.pointerId);
          break;
        }
      }
    };

    this.boundMove = (ev: PointerEvent) => {
      const wasm = this.host.wasm;
      const mm = this.host.render.metrics();
      this.ptrClientX = ev.clientX;
      this.ptrClientY = ev.clientY;
      const { px, py } = toCss(ev);
      this.host.space.pointers.trackHoverCss(px, py);
      this.host.state.patch((s) => {
        s.interaction.pointerNormalized = {
          x: px / Math.max(1, mm.cssW),
          y: py / Math.max(1, mm.cssH),
        };
        s.interaction.dragging = this.dragIdx !== null;
      });

      const discrete = this.host.state.get().ui.curveDrivingMode === 'discrete';

      const hitTest = () => {
        if (discrete) return;
        let hit: number | null = null;
        for (let i = 0; i < this.controls.length; i++) {
          if (this.controls[i]!.contains(px, py)) hit = i;
        }
        this.hoverIdx = hit;
        this.host.state.patch((s) => {
          s.interaction.hoverControlIndex = hit;
        });
        for (let i = 0; i < this.controls.length; i++) {
          const cp = this.controls[i]!;
          cp.state = hit === i ? 'hover' : 'idle';
        }
      };

      if (!wasm) {
        if (this.dragIdx === null) hitTest();
        return;
      }

      if (this.dragIdx !== null && !discrete) {
        const { wx, wy } = transformCssPointToWorld(px, py, this.curve.fit);
        wasm.updateControlPoint(this.dragIdx, wx, wy);
      } else if (!discrete) {
        hitTest();
      }
    };

    this.boundUp = (ev: PointerEvent) => {
      if (this.dragIdx !== null) {
        const cp = this.controls[this.dragIdx]!;
        cp.state = this.hoverIdx === this.dragIdx ? 'hover' : 'idle';
      }
      this.dragIdx = null;
      try {
        canvas.releasePointerCapture(ev.pointerId);
      } catch {
        /* ignore */
      }
    };

    canvas.addEventListener('pointerdown', this.boundDown);
    canvas.addEventListener('pointermove', this.boundMove);
    canvas.addEventListener('pointerup', this.boundUp);
    canvas.addEventListener('pointercancel', this.boundUp);
  }

  override onExit(): void {
    if (this.learningDemoTimer !== null) {
      clearTimeout(this.learningDemoTimer);
      this.learningDemoTimer = null;
    }
    this.offLearningDemo?.();
    this.offLearningDemo = null;

    const canvas = this.host.render.layer('interaction').canvas;
    if (this.boundDown) canvas.removeEventListener('pointerdown', this.boundDown);
    if (this.boundMove) canvas.removeEventListener('pointermove', this.boundMove);
    if (this.boundUp) {
      canvas.removeEventListener('pointerup', this.boundUp);
      canvas.removeEventListener('pointercancel', this.boundUp);
    }
    this.boundDown = this.boundMove = this.boundUp = null;
    this.dragIdx = null;
    this.host.ui.hideTooltip();
    this.host.render.configurePointerTargets({ graph: false, interaction: false });
  }

  override update(dt: number): void {
    this.dashPhase += dt * 16;
    const wasm = this.host.wasm;
    const m = this.host.render.metrics();
    const samples = this.host.state.get().curve.sampleCount;
    const dens = this.host.state.get().ui.density;
    const discrete = this.host.state.get().ui.curveDrivingMode === 'discrete';
    if (wasm && this.host.perf.compute.allowFullWasmResample(dens)) {
      this.curve.syncFromWasm(wasm, samples, m);
    }

    const xyDemo = this.curve.xyCss;
    if (wasm && !discrete) {
      const flat = wasm.pullControlWorldFlat();
      for (let i = 0; i < 4; i++) {
        const wx = flat[i * 2]!;
        const wy = flat[i * 2 + 1]!;
        const p = transformWorldPointToCss(wx, wy, this.curve.fit);
        const cp = this.controls[i]!;
        cp.cx = p.x;
        cp.cy = p.y;
        if (this.dragIdx === i) cp.state = 'active';
        else if (this.hoverIdx === i && this.dragIdx === null) cp.state = 'hover';
        else if (this.dragIdx === null) cp.state = 'idle';
      }
    } else {
      for (let i = 0; i < 4 && i * 2 + 1 < xyDemo.length; i++) {
        const cp = this.controls[i]!;
        cp.cx = xyDemo[i * 2]!;
        cp.cy = xyDemo[i * 2 + 1]!;
      }
    }

    const pc = this.host.state.get().interaction.pointerCss;
    if (pc && this.curve.sampleCount >= 4) {
      const r = this.hoverCtl.sampleCurve(this.curve, pc.x, pc.y, 26);
      this.host.state.patch((s) => {
        s.interaction.hoverNearCurve = r.near;
        s.interaction.curveHoverT = r.t;
      });
    }

    const gt = this.host.state.get().animation.globalTime;
    const seg = this.host.state.get().scroll.segmentLocal;
    this.casteljauT = (gt * 0.22 + seg * 0.08) % 1;

    const inh = this.host.state.get().interaction;
    if (wasm && this.curve.sampleCount >= 2) {
      this.ctrlWorldHud.set(wasm.pullControlWorldFlat().subarray(0, 8));
      this.host.ui.feedCurveTelemetry(
        summarizeCurveObject(this.curve, wasm.curveRevision(), this.ctrlWorldHud),
      );
    }

    if (inh.hoverNearCurve && inh.curveHoverT !== null) {
      const t = inh.curveHoverT;
      this.host.ui.showMathTooltip(
        `<span class="cs-math-tip">κ 热点</span> · <span class="cs-type-mono-readout">t≈${t.toFixed(3)}</span>`,
        this.ptrClientX,
        this.ptrClientY,
      );
    } else {
      this.host.ui.hideTooltip();
    }

    this.host.perf.dirty.submitGraphBBox(this.curve.computeCssBounds(m.cssW, m.cssH));
  }

  override render(alpha: number): void {
    const m = this.host.render.metrics();
    const graph = this.host.render.layer('graph').ctx;
    const ia = this.host.render.layer('interaction').ctx;
    const gt = this.host.state.get().animation.globalTime;

    this.grid.render(graph, m.cssW, m.cssH, gt * 0.07 + this.host.state.get().scroll.segmentLocal * 0.35);

    const inh = this.host.state.get().interaction;
    const discrete = this.host.state.get().ui.curveDrivingMode === 'discrete';
    const hiHeat = inh.hoverNearCurve ? 1.35 : 1;
    const heatI = this.host.state.get().ui.heatIntensity;
    const snapHeat = this.host.state.get();
    const heatOk = this.host.perf.compute.allowHeatmap(snapHeat.ui.density, snapHeat.animation.reducedMotion);

    if (this.curve.sampleCount >= 2) {
      graph.save();
      graph.globalAlpha = Math.min(1, 0.92 + (hiHeat - 1) * 0.08) * heatI;
      if (heatOk) {
        this.heat.renderRibbon(graph, this.curve);
        this.heat.renderFine(graph, this.curve);
      }
      graph.restore();

      GlowEffect.strokePath(graph, 'rgba(120,240,200,0.2)', 6, 24, (c) => {
        this.curves.smoothStroke(c, this.curve, 'rgba(160,255,220,0.38)', 2.8, this.dashPhase);
      });
      this.curves.smoothStroke(graph, this.curve, 'rgba(210,255,235,0.95)', 2.2, this.dashPhase);

      this.kappaVis.renderDirections(graph, this.curve, this.heat.gradient, 5, 38);

      const idx = Math.min(
        this.curve.sampleCount - 2,
        Math.max(1, Math.floor(this.casteljauT * (this.curve.sampleCount - 1))),
      );
      this.fren.renderFrameAtIndex(
        graph,
        this.curve,
        idx,
        52,
        40,
        this.tangentVec,
        this.normalVec,
        alpha,
      );

      if (!discrete) {
        for (let i = 0; i < 4; i++) {
          const cp = this.controls[i]!;
          this.ctrlFlat[i * 2] = cp.cx;
          this.ctrlFlat[i * 2 + 1] = cp.cy;
        }
        this.bez.renderCubicNet(graph, this.ctrlFlat, 'rgba(180,220,255,0.45)');
        this.bez.renderCasteljauHull(graph, this.ctrlFlat, this.casteljauT);
      }
    }

    ia.save();
    const pal = {
      ring: 'rgba(186,244,255,0.95)',
      core: 'rgba(40,56,78,0.92)',
      glow: 'rgba(120,220,255,0.65)',
    };
    if (!discrete) {
      for (const c of this.controls) {
        c.renderHandle(ia, pal);
      }
    }
    ia.restore();
  }
}
