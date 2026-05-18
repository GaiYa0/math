import type { WasmBridge, WasmTelemetrySink } from '../wasm/WasmBridge.js';

/** WASM 边界统一：遥测、ABI、内存页观测。 */
export class WasmIntegrator {
  static attachTelemetry(bridge: WasmBridge, sink: WasmTelemetrySink | null): void {
    bridge.setTelemetrySink(sink);
  }

  static safeMemoryPages(bridge: WasmBridge | null): number {
    return bridge?.wasmMemoryPages() ?? 0;
  }
}
