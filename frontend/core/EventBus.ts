import type { AppStateSnapshot } from '../state/AppState.js';
import type { PerformancePulse } from '../performance/PerfTypes.js';

/** 类型安全事件图（扩展时在此集中声明）。 */
export type CsEventMap = {
  'state:changed': { snapshot: Readonly<AppStateSnapshot> };
  'scene:transition': { from: string | null; to: string };
  'wasm:ready': { abi: number };
  'render:stats': { fps: number; frameMs: number; updates: number };
  'perf:wasm': { ms: number };
  'perf:pulse': PerformancePulse;
  'perf:particles': { count: number };
  'math:param-preview': { xTex: string; yTex: string };
  /** L3：宿主在切入实验区后投递；ExperimentScene 订阅执行预设（需防抖 / WASM 降级）。 */
  'learning:demo-request': { presetId: string; targetScene: string };
};

type Listener<K extends keyof CsEventMap> = (payload: CsEventMap[K]) => void;

/**
 * 轻量 pub/sub —— 无 DOM 依赖；便于 Scene / Engine / Debug 解耦。
 */
export class EventBus {
  private readonly listeners = new Map<keyof CsEventMap, Set<Listener<keyof CsEventMap>>>();

  on<K extends keyof CsEventMap>(key: K, fn: Listener<K>): () => void {
    let set = this.listeners.get(key);
    if (!set) {
      set = new Set();
      this.listeners.set(key, set);
    }
    set.add(fn as Listener<keyof CsEventMap>);
    return () => this.off(key, fn);
  }

  once<K extends keyof CsEventMap>(key: K, fn: Listener<K>): () => void {
    const off = this.on(key, (payload) => {
      off();
      fn(payload);
    });
    return off;
  }

  off<K extends keyof CsEventMap>(key: K, fn: Listener<K>): void {
    const set = this.listeners.get(key);
    if (!set) return;
    set.delete(fn as Listener<keyof CsEventMap>);
  }

  emit<K extends keyof CsEventMap>(key: K, payload: CsEventMap[K]): void {
    const set = this.listeners.get(key);
    if (!set) return;
    for (const fn of set) {
      fn(payload);
    }
  }
}
