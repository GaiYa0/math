import type { ClearStrategy } from '../render/canvas/CanvasManager.js';
import type { FPSMonitor } from './FPSMonitor.js';
import type { RenderProfiler } from './RenderProfiler.js';
import type { WasmProfiler } from './WasmProfiler.js';

export interface PerformancePulse {
  fps: ReturnType<FPSMonitor['snapshot']>;
  memory: {
    jsHeapUsedMb: number | null;
    particleKb: number;
    canvasBackingMb: number;
  };
  render: ReturnType<RenderProfiler['snapshot']>;
  wasm: ReturnType<WasmProfiler['snapshot']>;
  clearStrategy: ClearStrategy;
}
