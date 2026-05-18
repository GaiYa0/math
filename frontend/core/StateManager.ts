import { EventBus } from './EventBus.js';
import { createDefaultAppState, type AppStateSnapshot } from '../state/AppState.js';

/**
 * 单向状态树：外部仅通过 `patch` / `replace` 写入，订阅走 EventBus。
 */
export class StateManager {
  private snapshot: AppStateSnapshot;

  constructor(private readonly bus: EventBus) {
    this.snapshot = createDefaultAppState();
  }

  /** 深度只读视图（仍应避免篡改嵌套对象引用）。 */
  get(): Readonly<AppStateSnapshot> {
    return this.snapshot;
  }

  replace(next: AppStateSnapshot): void {
    this.snapshot = next;
    this.bus.emit('state:changed', { snapshot: this.snapshot });
  }

  /** 可变补丁（同步 mutation）—— Phase 3 保持简单；后续可换 immer。 */
  patch(mutator: (draft: AppStateSnapshot) => void): void {
    mutator(this.snapshot);
    this.bus.emit('state:changed', { snapshot: this.snapshot });
  }
}
