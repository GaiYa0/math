import type { PerformanceManager } from '../../performance/PerformanceManager.js';
import type { FixResult } from './types.js';

export class MemoryFixer {
  /** 释放性能子系统监听，防止 EventBus 悬挂。 */
  static disposePerformanceManager(perf: PerformanceManager | null | undefined): FixResult {
    if (!perf) return { applied: [], hints: ['PerformanceManager 未挂载'] };
    perf.dispose();
    return { applied: ['PerformanceManager.dispose()'], hints: [] };
  }

  static hintParticleBudget(compact: boolean): FixResult {
    return {
      applied: [],
      hints: compact ? ['compact：粒子预算改用 ParticleOptimizer.effectiveMax'] : [],
    };
  }
}
