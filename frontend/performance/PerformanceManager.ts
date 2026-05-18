import type { EventBus } from '../core/EventBus.js';
import type { FrameStats } from '../render/FrameScheduler.js';
import type { RenderEngine } from '../render/RenderEngine.js';
import type { WasmBridge } from '../wasm/WasmBridge.js';
import type { ClearStrategy } from '../render/canvas/CanvasManager.js';
import type { UiDensity } from '../state/AppState.js';
import { DirtyRectCoordinator } from '../optimization/DirtyRectSystem.js';
import { ComputeScheduler } from '../optimization/ComputeScheduler.js';
import { FPSMonitor } from './FPSMonitor.js';
import { MemoryTracker } from './MemoryTracker.js';
import { RenderProfiler } from './RenderProfiler.js';
import { WasmProfiler } from './WasmProfiler.js';

import type { PerformancePulse } from './PerfTypes.js';

export type { PerformancePulse };

/**
 * 聚合 FPS / 内存 / 渲染 / WASM 遥测，并协调脏矩形清屏策略。
 */
export class PerformanceManager {
  readonly fps = new FPSMonitor();
  readonly memory = new MemoryTracker();
  readonly render = new RenderProfiler();
  readonly wasmProf = new WasmProfiler();
  readonly dirty = DirtyRectCoordinator.instance;
  readonly compute = new ComputeScheduler();

  private off: Array<() => void> = [];
  private frameCounter = 0;
  private lastStrategy: ClearStrategy = 'full';

  constructor(
    private readonly events: EventBus,
    private readonly renderEngine: RenderEngine,
    wasm: WasmBridge | null,
  ) {
    wasm?.setTelemetrySink?.({
      onBridge: (kind, byteEstimate) => this.wasmProf.recordBridge(kind, byteEstimate),
    });
  }

  attach(): void {
    this.off.push(
      this.events.on('render:stats', (st) => {
        this.fps.record(st.frameMs, st.fps);
        const m = this.renderEngine.metrics();
        this.memory.setCanvasMetrics(m.cssW, m.cssH, m.dpr);
      }),
      this.events.on('perf:wasm', ({ ms }) => this.wasmProf.recordTick(ms)),
      this.events.on('perf:particles', ({ count }) => {
        this.memory.setParticleTelemetry(count);
        this.render.setParticles(count);
      }),
      this.events.on('state:changed', () => {
        const m = this.renderEngine.metrics();
        this.memory.setCanvasMetrics(m.cssW, m.cssH, m.dpr);
      }),
    );
  }

  markFrameStart(): void {
    this.compute.nextFrame();
    this.dirty.beginFrame();
    this.render.beginFrame();
    this.frameCounter++;
  }

  resolveClearStrategy(density: UiDensity): ClearStrategy {
    const m = this.renderEngine.metrics();
    this.lastStrategy = this.dirty.resolveStrategy(this.renderEngine.canvas, m.cssW, m.cssH, density);
    return this.lastStrategy;
  }

  markFrameEnd(stats: FrameStats): void {
    this.render.estimateFromLayers(5, stats.updatesExecuted);
    if (this.frameCounter % 68 === 0) {
      const mem = this.memory.sample();
      const pulse: PerformancePulse = {
        fps: this.fps.snapshot(),
        memory: {
          jsHeapUsedMb: mem.jsHeapUsedMb,
          particleKb: mem.particleBytesEstimate / 1024,
          canvasBackingMb: mem.canvasBackingEstimateMb,
        },
        render: this.render.snapshot(),
        wasm: this.wasmProf.snapshot(),
        clearStrategy: this.lastStrategy,
      };
      this.events.emit('perf:pulse', pulse);
    }
  }

  dispose(): void {
    for (const u of this.off) u();
    this.off = [];
  }
}
