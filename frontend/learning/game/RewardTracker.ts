import type { ProgressTracker } from '../path/ProgressTracker.js';

/**
 * 奖励汇总（读取 ProgressTracker，不做重复持久化）。
 */
export class RewardTracker {
  constructor(private readonly progress: ProgressTracker) {}

  totalExploration(): number {
    return this.progress.explorationScore;
  }

  tier(): number {
    return this.progress.challengeTier;
  }
}
