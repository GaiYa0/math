import type { StateManager } from '../../core/StateManager.js';
import type { FixResult } from './types.js';

export class StateFixer {
  /** 若切换 Scene 中途异常，清理 pending 标记（最小侵入）。 */
  static clearPendingScene(state: StateManager): FixResult {
    let touched = false;
    state.patch((s) => {
      if (s.sceneMeta.pendingId !== null) {
        s.sceneMeta.pendingId = null;
        touched = true;
      }
    });
    return {
      applied: touched ? ['sceneMeta.pendingId cleared'] : [],
      hints: touched ? ['检查 SceneManager.goto 异常路径'] : [],
    };
  }
}
