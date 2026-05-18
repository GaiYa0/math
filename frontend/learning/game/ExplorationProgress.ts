import type { ProgressTracker } from '../path/ProgressTracker.js';

/**
 * 探索里程碑曲线（用于 HUD / 成就前置）。
 */
export class ExplorationProgress {
  constructor(private readonly progress: ProgressTracker) {}

  ratioToNextMilestone(): number {
    const m = [24, 48, 96, 160];
    const s = this.progress.explorationScore;
    let prev = 0;
    for (const target of m) {
      if (s < target) return (s - prev) / Math.max(1, target - prev);
      prev = target;
    }
    return 1;
  }

  label(): string {
    const s = this.progress.explorationScore;
    if (s < 24) return '探索 · 起步';
    if (s < 96) return '探索 · 深入';
    if (s < 200) return '探索 · 巡航';
    return '探索 · 星图漫游';
  }
}
