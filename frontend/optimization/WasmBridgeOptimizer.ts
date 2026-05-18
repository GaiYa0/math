import type { WasmBridge } from '../wasm/WasmBridge.js';

/**
 * WASM 桥接优化封装：统计 + 可选节流（保留最小侵入包装）。
 */
export class WasmBridgeOptimizer {
  constructor(private readonly inner: WasmBridge) {}

  get bridge(): WasmBridge {
    return this.inner;
  }

  /** 预估一次全曲线拉取的序列化字节（双精度平面）。 */
  static estimateCurvePullBytes(sampleCount: number): number {
    return sampleCount * (2 + 1 + 2 + 2) * 8;
  }
}
