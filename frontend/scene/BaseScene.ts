import type { LearningKit } from '../learning/LearningKit.js';
import type { ResourceManager } from '../core/ResourceManager.js';
import type { EventBus } from '../core/EventBus.js';
import type { RenderEngine } from '../render/RenderEngine.js';
import type { WasmBridge } from '../wasm/WasmBridge.js';
import type { StateManager } from '../core/StateManager.js';
import type { SpaceKit } from '../core/SpaceInteractionModule.js';
import type { UIManager } from '../ui/core/UIManager.js';
import type { PerformanceManager } from '../performance/PerformanceManager.js';

/** @see SceneManager `SceneHostContext` —— 延迟导入避免环依赖。 */
export interface SceneHostContext {
  readonly events: EventBus;
  readonly state: StateManager;
  readonly render: RenderEngine;
  readonly wasm: WasmBridge | null;
  readonly resources: ResourceManager;
  /** Phase 5：虚拟滚动 / 指针 / 相机 / 叙事时间轴。 */
  readonly space: SpaceKit;
  /** Phase 6：设计系统 / HUD / 控件坞。 */
  readonly ui: UIManager;
  /** Phase 7：知识图谱 / 学习路径 / 挑战系统。 */
  readonly learning: LearningKit;
  /** Phase 8：性能 / 脏矩形 / 计算调度。 */
  readonly perf: PerformanceManager;
}

/**
 * 场景基类：生命周期严格顺序 `preload → init → onEnter → (update/render) → onExit → destroy`。
 */
export abstract class BaseScene {
  constructor(protected readonly host: SceneHostContext) {}

  preload(): void | Promise<void> {
    return undefined;
  }

  abstract init(): void | Promise<void>;

  update(_dt: number): void {
    return undefined;
  }

  render(_alpha: number): void {
    return undefined;
  }

  onEnter(): void | Promise<void> {
    return undefined;
  }

  onExit(): void | Promise<void> {
    return undefined;
  }

  destroy(): void | Promise<void> {
    return undefined;
  }
}
