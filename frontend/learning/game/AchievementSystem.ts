import type { KnowledgeGraph } from '../../knowledge/graph/KnowledgeGraph.js';
import type { ProgressTracker } from '../path/ProgressTracker.js';

/**
 * 轻量成就：阈值触发 + 去重授予。
 */
export class AchievementSystem {
  tick(progress: ProgressTracker, graph: KnowledgeGraph): string[] {
    const granted: string[] = [];
    const { mastered, explored } = progress.snapshotMetrics(graph);
    const totalNodes = graph.nodes.length;

    if (explored >= 24 && progress.grantAchievement('explorer-bronze')) {
      granted.push('explorer-bronze');
    }
    if (explored >= 96 && progress.grantAchievement('explorer-silver')) {
      granted.push('explorer-silver');
    }

    if (mastered >= Math.ceil(totalNodes * 0.4) && progress.grantAchievement('scholar-40')) {
      granted.push('scholar-40');
    }
    if (mastered >= totalNodes && progress.grantAchievement('scholar-complete')) {
      granted.push('scholar-complete');
    }

    if (progress.challengeTier >= 4 && progress.grantAchievement('challenge-tier4')) {
      granted.push('challenge-tier4');
    }

    return granted;
  }
}
