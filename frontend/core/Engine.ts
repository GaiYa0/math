import type { FrameScheduler, FrameStats } from '../render/FrameScheduler.js';
import type { RenderEngine } from '../render/RenderEngine.js';
import type { WasmBridge } from '../wasm/WasmBridge.js';
import type { PerformanceManager } from '../performance/PerformanceManager.js';
import { EventBus } from './EventBus.js';
import { SceneManager } from './SceneManager.js';
import { StateManager } from './StateManager.js';

export interface EngineModule {
  init(engine: Engine): void | Promise<void>;
  dispose(engine: Engine): void | Promise<void>;
  /** 每帧在 Scene.update 之前调用（滚动 / 相机 / 指针收敛）。 */
  frame?(engine: Engine, dt: number, alpha: number): void;
}

export interface EngineHooks {
  onFixedStep?(dt: number): void;
  onVariable?(alpha: number): void;
}

/**
 * TS 侧运行回路：`FrameScheduler` 驱动 Scene /（可选）WASM tick。
 */
export class Engine {
  /** pause / resume 闸门 */
  private running = true;
  private destroyed = false;

  constructor(
    private readonly scheduler: FrameScheduler,
    readonly scenes: SceneManager,
    readonly state: StateManager,
    readonly render: RenderEngine,
    readonly events: EventBus,
    readonly wasm: WasmBridge | null,
    private readonly perf: PerformanceManager,
    private readonly modules: EngineModule[] = [],
    private hooks: EngineHooks = {},
  ) {}

  setHooks(hooks: EngineHooks): void {
    this.hooks = hooks;
  }

  async init(): Promise<void> {
    for (const m of this.modules) {
      await m.init(this);
    }
  }

  start(): void {
    if (this.destroyed) return;
    this.running = true;
    this.scheduler.start(({ dt, alpha, fixedSteps, stats }) => {
      if (!this.running || this.destroyed) return;
      this.tick(dt, alpha, fixedSteps, stats);
      this.events.emit('render:stats', {
        fps: stats.fps,
        frameMs: stats.frameMs,
        updates: stats.updatesExecuted,
      });
    });
  }

  pause(): void {
    this.running = false;
    this.scheduler.pause();
  }

  resume(): void {
    if (this.destroyed) return;
    this.start();
  }

  private tick(dt: number, alpha: number, fixedSteps: number, stats: FrameStats): void {
    const spd = Math.max(0.05, Math.min(4, this.state.get().animation.speed));
    this.state.patch((s) => {
      s.animation.globalTime += dt * spd;
    });

    this.perf.markFrameStart();

    if (this.wasm) {
      try {
        const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
        this.wasm.tick(dt);
        const t1 = typeof performance !== 'undefined' ? performance.now() : 0;
        this.events.emit('perf:wasm', { ms: Math.max(0, t1 - t0) });
      } catch {
        /* 交由宿主控制台观察；不在热路径抛中断渲染 */
      }
    }

    for (let i = 0; i < fixedSteps; i++) {
      this.hooks.onFixedStep?.(this.scheduler.fixedDt);
    }

    for (const m of this.modules) {
      m.frame?.(this, dt, alpha);
    }

    void this.scenes.update(dt);

    this.hooks.onVariable?.(alpha);

    const rs = this.state.get();
    const strat = this.perf.resolveClearStrategy(rs.ui.density);
    if (this.wasm) {
      this.perf.memory.setWasmPages(this.wasm.wasmMemoryPages());
    }

    this.render.beginFrame({
      debugHud: rs.ui.showDebugOverlay,
      stats,
      clearStrategy: strat,
    });
    void this.scenes.render(alpha);
    this.render.endFrame();
    this.perf.markFrameEnd(stats);
  }

  async destroy(): Promise<void> {
    this.destroyed = true;
    this.scheduler.stop();
    for (const m of this.modules) {
      await m.dispose(this);
    }
    await this.scenes.destroyActive();
    this.render.dispose();
  }
}
