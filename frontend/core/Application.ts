import { Engine } from './Engine.js';
import { EventBus } from './EventBus.js';
import { ResourceManager } from './ResourceManager.js';
import { SceneManager } from './SceneManager.js';
import { StateManager } from './StateManager.js';
import { FrameScheduler } from '../render/FrameScheduler.js';
import { RenderEngine } from '../render/RenderEngine.js';
import type { SceneHostContext } from '../scene/BaseScene.js';
import { CurvatureScene } from '../scene/CurvatureScene.js';
import { ExperimentScene } from '../scene/ExperimentScene.js';
import { FrenetScene } from '../scene/FrenetScene.js';
import { HeroScene } from '../scene/HeroScene.js';
import { KnowledgeGraphScene } from '../scene/KnowledgeGraphScene.js';
import { LearningScene } from '../scene/LearningScene.js';
import { ChallengeScene } from '../scene/ChallengeScene.js';
import { HOST_IDS, SCENE_IDS, readWasmGlueUrl } from '../scripts/config.js';
import { WasmBridge } from '../wasm/WasmBridge.js';
import { WasmLoader } from '../wasm/WasmLoader.js';
import { createSpaceKit, SpaceInteractionModule } from './SpaceInteractionModule.js';
import { UIManager } from '../ui/core/UIManager.js';
import { LearningKit } from '../learning/LearningKit.js';
import { PerformanceManager } from '../performance/PerformanceManager.js';
import { DEFAULT_FORMULA_WORLD_SCALE, sampleParametricWorldPolyline } from '../math/parametricEval.js';

/**
 * 宿主单例：系统启动 / WASM / RenderLoop / Scene / 生命周期。
 */
export class Application {
  private static singleton: Application | null = null;

  static get(): Application {
    Application.singleton ??= new Application();
    return Application.singleton;
  }

  private engine: Engine | null = null;
  private perf: PerformanceManager | null = null;
  private resources: ResourceManager | null = null;
  private spaceKit: ReturnType<typeof createSpaceKit> | null = null;
  private uiManager: UIManager | null = null;
  private learningKit: LearningKit | null = null;
  private wasmHooksOff: Array<() => void> = [];

  private constructor() {}

  async bootstrap(root: HTMLElement): Promise<void> {
    const events = new EventBus();
    const state = new StateManager(events);
    const resources = new ResourceManager();
    this.resources = resources;

    const canvasMount = root.querySelector<HTMLElement>(`#${HOST_IDS.canvasStack}`);
    if (!canvasMount) {
      throw new Error(`Application: #${HOST_IDS.canvasStack} required`);
    }

    const spaceStage =
      root.querySelector<HTMLElement>(`#${HOST_IDS.spaceStage}`) ?? canvasMount.parentElement ?? root;

    const render = new RenderEngine(canvasMount, root);
    render.mountLayers();

    const spaceKit = createSpaceKit(state, root, render);
    this.spaceKit = spaceKit;

    const overlayHost =
      root.querySelector<HTMLElement>(`#${HOST_IDS.overlayRoot}`) ?? root;

    const spaceModule = new SpaceInteractionModule(root, spaceStage, overlayHost, spaceKit);

    let wasm: WasmBridge | null = null;
    try {
      const glueUrl = readWasmGlueUrl();
      const raw = await WasmLoader.instantiate(glueUrl);
      wasm = new WasmBridge(raw);
      wasm.assertAbi();
      wasm.bootstrapKernel();
      events.emit('wasm:ready', { abi: raw.engineAbiVersion() });
    } catch (err) {
      console.warn('[Application] WASM boot skipped —', err);
    }

    const ui = new UIManager(root, state, events, render, wasm, spaceKit);
    ui.mount();
    this.uiManager = ui;

    if (wasm) {
      wasm.setCurveSampleCount(state.get().curve.sampleCount);
      this.wasmHooksOff.push(
        events.on('state:changed', ({ snapshot }) => {
          wasm.setCurveSampleCount(snapshot.curve.sampleCount);
        }),
      );
      this.wasmHooksOff.push(
        events.on('math:param-preview', ({ xTex, yTex }) => {
          wasm.setCurveSampleCount(state.get().curve.sampleCount);
          const n = wasm.curveSampleCount();
          const sampled = sampleParametricWorldPolyline(xTex, yTex, n, DEFAULT_FORMULA_WORLD_SCALE);
          if (!sampled.ok || !sampled.xy) {
            state.patch((s) => {
              s.ui.paramFormulaHint = sampled.ok === false ? sampled.error : '采样失败';
              s.ui.paramFormulaHintIsError = true;
            });
            return;
          }
          try {
            wasm.uploadDiscreteCurveInto(sampled.xy);
            state.patch((s) => {
              s.ui.curveDrivingMode = 'discrete';
              s.ui.paramFormulaHint = '已应用到 WASM 离散采样（数值 κ / Frenet）';
              s.ui.paramFormulaHintIsError = false;
            });
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            state.patch((s) => {
              s.ui.paramFormulaHint = `WASM：${msg}`;
              s.ui.paramFormulaHintIsError = true;
            });
          }
        }),
      );
    }

    const perf = new PerformanceManager(events, render, wasm);
    perf.attach();
    this.perf = perf;

    const learning = new LearningKit(events, state);
    this.learningKit = learning;

    events.on('scene:transition', ({ to }) => {
      if (to !== SCENE_IDS.experiment) return;
      const presetId = learning.takePendingExperimentDemoPreset();
      if (!presetId) return;
      events.emit('learning:demo-request', { presetId, targetScene: SCENE_IDS.experiment });
    });

    const host: SceneHostContext = {
      events,
      state,
      render,
      wasm,
      resources,
      space: spaceKit,
      ui,
      learning,
      perf,
    };

    const scenes = new SceneManager(host);
    scenes.register(SCENE_IDS.hero, () => new HeroScene(host));
    scenes.register(SCENE_IDS.curvature, () => new CurvatureScene(host));
    scenes.register(SCENE_IDS.experiment, () => new ExperimentScene(host));
    scenes.register(SCENE_IDS.frenet, () => new FrenetScene(host));
    scenes.register(SCENE_IDS.graph, () => new KnowledgeGraphScene(host));
    scenes.register(SCENE_IDS.learning, () => new LearningScene(host));
    scenes.register(SCENE_IDS.challenge, () => new ChallengeScene(host));

    const scheduler = new FrameScheduler({ fixedDt: 1 / 120, maxFps: 120 });
    const engine = new Engine(scheduler, scenes, state, render, events, wasm, perf, [spaceModule]);

    this.engine = engine;

    await engine.init();
    await scenes.goto(SCENE_IDS.hero, 0);
    engine.start();

    this.bindDevShortcuts();
    window.addEventListener('beforeunload', () => {
      void this.shutdown();
    });
  }

  /** 调试：`D` HUD；`1-7` 幕跳转（同步虚拟滚动相位）。 */
  private bindDevShortcuts(): void {
    window.addEventListener('keydown', (ev) => {
      const eng = this.engine;
      const kit = this.spaceKit;
      if (!eng) return;

      if (ev.key === 'd' || ev.key === 'D') {
        eng.state.patch((s) => {
          s.ui.showDebugOverlay = !s.ui.showDebugOverlay;
        });
      }

      const hot: Record<string, string> = {
        '1': SCENE_IDS.hero,
        '2': SCENE_IDS.curvature,
        '3': SCENE_IDS.experiment,
        '4': SCENE_IDS.frenet,
        '5': SCENE_IDS.graph,
        '6': SCENE_IDS.learning,
        '7': SCENE_IDS.challenge,
      };
      const target = hot[ev.key];
      if (target && kit) {
        const ep = kit.scrollTimeline.entryProgress(target);
        const h = eng.render.metrics().cssH;
        kit.scroll.setTargetProgress(ep, h);
        kit.navigator.alignToProgress(kit.scrollTimeline, ep);
        void eng.scenes.goto(target, 0);
      }
    });
  }

  async shutdown(): Promise<void> {
    for (const off of this.wasmHooksOff) off();
    this.wasmHooksOff = [];

    this.uiManager?.dispose();
    this.uiManager = null;
    this.learningKit?.dispose();
    this.learningKit = null;
    this.spaceKit = null;

    if (this.engine) {
      await this.engine.destroy();
      this.engine = null;
    }
    this.perf?.dispose();
    this.perf = null;
    this.resources?.dispose();
    this.resources = null;
  }
}
