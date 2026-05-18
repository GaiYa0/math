import { DirtyRectCoordinator } from '../../optimization/DirtyRectSystem.js';
import type { FixResult } from './types.js';

export class RenderFixer {
  /** 关闭实验性局部清屏，消除多层 Canvas 残影风险。 */
  static disableExperimentalLocalClear(): FixResult {
    DirtyRectCoordinator.instance.setExperimentalLocalClear(false);
    return { applied: ['DirtyRectCoordinator.setExperimentalLocalClear(false)'], hints: [] };
  }

  /** 可选：为调试强制 full clear。 */
  static forceFullClearStrategyHint(): FixResult {
    return {
      applied: [],
      hints: ['Engine 已默认 clearStrategy full（experimentalLocalClear=false）'],
    };
  }
}
