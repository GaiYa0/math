import type { Engine, EngineModule } from './Engine.js';
import type { StateManager } from './StateManager.js';
import type { RenderEngine } from '../render/RenderEngine.js';
import { ScrollManager } from '../interaction/scroll/ScrollManager.js';
import { ScrollTimeline } from '../interaction/scroll/ScrollTimeline.js';
import { SceneNavigator } from '../interaction/scroll/SceneNavigator.js';
import { PointerManager } from '../interaction/pointer/PointerManager.js';
import { Timeline } from '../animation/Timeline.js';
import { TransitionManager } from '../animation/TransitionManager.js';
import { MotionController } from '../animation/MotionController.js';
import { CameraController } from '../scene/camera/CameraController.js';
import { ParallaxSystem } from '../scene/camera/ParallaxSystem.js';
import { SCENE_IDS } from '../scripts/config.js';

/** Phase 5：滚动叙事 / 指针 / 相机 / 视差的聚合外壳（注入 SceneHostContext）。 */
export interface SpaceKit {
  readonly scroll: ScrollManager;
  readonly pointers: PointerManager;
  readonly timeline: Timeline;
  readonly transitions: TransitionManager;
  readonly motion: MotionController;
  readonly camera: CameraController;
  readonly navigator: SceneNavigator;
  readonly parallax: ParallaxSystem;
  readonly scrollTimeline: ScrollTimeline;
}

export function createSpaceKit(state: StateManager, root: HTMLElement, render: RenderEngine): SpaceKit {
  const scroll = new ScrollManager(state);
  const pointers = new PointerManager(root, scroll, state, () => render.metrics());
  const timeline = new Timeline();
  timeline.duration = 48;
  const transitions = new TransitionManager();
  const motion = new MotionController();
  const camera = new CameraController();
  const navigator = new SceneNavigator();
  const parallax = new ParallaxSystem();
  const scrollTimeline = new ScrollTimeline();
  navigator.bindScroll({
    getProgress: () => scroll.getProgress(render.metrics().cssH),
    setProgress: (p) => scroll.setTargetProgress(p, render.metrics().cssH),
    snapProgress: (p) => scroll.snapToProgress(p, render.metrics().cssH),
  });
  return {
    scroll,
    pointers,
    timeline,
    transitions,
    motion,
    camera,
    navigator,
    parallax,
    scrollTimeline,
  };
}

export class SpaceInteractionModule implements EngineModule {
  private offTransition: (() => void) | null = null;

  constructor(
    private readonly root: HTMLElement,
    private readonly spaceStage: HTMLElement,
    private readonly overlayHost: HTMLElement,
    private readonly kit: SpaceKit,
  ) {}

  init(engine: Engine): void {
    this.kit.pointers.attach();
    this.kit.transitions.mount(this.overlayHost);
    this.offTransition = engine.events.on('scene:transition', () => {
      this.kit.transitions.pulse(0.42);
    });
  }

  frame(engine: Engine, dt: number, _alpha: number): void {
    void _alpha;
    const m = engine.render.metrics();
    this.kit.scroll.tick(dt, m.cssH);
    const prog = this.kit.scroll.getProgress(m.cssH);
    const seg = this.kit.scrollTimeline.resolve(prog);
    this.kit.scroll.patchSegment({ segmentIndex: seg.index, segmentLocal: seg.local });
    this.kit.navigator.sync(engine.scenes, this.kit.scrollTimeline, prog);

    const pinch = this.kit.pointers.gestures.pinchZoom;
    const panGain =
      seg.sceneId === SCENE_IDS.experiment ? 1.42 : seg.sceneId === SCENE_IDS.frenet ? 1.28 : 1;
    this.kit.camera.tick(dt, prog, seg.local, seg.sceneId, null, m.cssW, m.cssH, pinch, panGain);

    this.spaceStage.style.transformOrigin = '50% 50%';
    this.spaceStage.style.willChange = 'transform';
    this.spaceStage.style.transform = this.kit.camera.stageTransform();

    const vel = engine.state.get().scroll.velocity;
    this.kit.parallax.tick(dt, vel, seg.local);
    engine.render.canvas.setLayerParallaxPx(this.kit.parallax.layerOffsets(m));

    const syncPhase = seg.index / this.kit.scrollTimeline.segments.length + seg.local / this.kit.scrollTimeline.segments.length;
    this.kit.timeline.seekNormalized(syncPhase);
    this.kit.timeline.tick(dt * 0.5);

    engine.state.patch((s) => {
      s.camera.cx = this.kit.camera.cam.x;
      s.camera.cy = this.kit.camera.cam.y;
      s.camera.zoom = this.kit.camera.cam.zoom;
    });

    this.kit.motion.dampFactor(dt);
    this.kit.transitions.tick(dt);
  }

  dispose(engine: Engine): void {
    if (this.offTransition) this.offTransition();
    this.offTransition = null;
    this.kit.pointers.dispose();
    this.kit.transitions.dispose(this.overlayHost);
    engine.render.canvas.setLayerParallaxPx({});
    this.spaceStage.style.transform = 'none';
    this.spaceStage.style.willChange = 'auto';
  }
}
