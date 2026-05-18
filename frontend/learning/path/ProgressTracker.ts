import type { EventBus } from '../../core/EventBus.js';
import type { StateManager } from '../../core/StateManager.js';
import type { KnowledgeGraph } from '../../knowledge/graph/KnowledgeGraph.js';
import { KnowledgeUnlock } from './KnowledgeUnlock.js';
import { LearningPath } from './LearningPath.js';

const STORAGE_KEY = 'cs-learning-progress-v1';

export interface PersistedLearningV1 {
  version: 1;
  studied: string[];
  mastered: string[];
  quizScores: Record<string, number>;
  challengeTier: number;
  achievements: string[];
  explorationScore: number;
}

/**
 * 本地持久化 + 与学习 HUD / 解锁器同步（避免重复 layout thrashing）。
 */
export class ProgressTracker {
  private readonly studied = new Set<string>();
  private readonly mastered = new Set<string>();
  private quizScores: Record<string, number> = {};
  challengeTier = 1;
  private achievements = new Set<string>();
  explorationScore = 0;
  private readonly unlock = new KnowledgeUnlock();
  private dirty = false;

  constructor(
    private readonly events: EventBus,
    private readonly state: StateManager,
    private readonly graph: KnowledgeGraph,
  ) {
    this.restore();
    this.flushUnlock();
    this.syncAppState();
  }

  private restore(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as PersistedLearningV1;
      if (data.version !== 1) return;
      data.studied.forEach((id) => this.studied.add(id));
      data.mastered.forEach((id) => this.mastered.add(id));
      this.quizScores = { ...data.quizScores };
      this.challengeTier = Math.max(1, Math.min(5, data.challengeTier || 1));
      data.achievements.forEach((a) => this.achievements.add(a));
      this.explorationScore = data.explorationScore ?? 0;
    } catch {
      /* ignore corrupt storage */
    }
  }

  persist(): void {
    const payload: PersistedLearningV1 = {
      version: 1,
      studied: [...this.studied],
      mastered: [...this.mastered],
      quizScores: { ...this.quizScores },
      challengeTier: this.challengeTier,
      achievements: [...this.achievements],
      explorationScore: this.explorationScore,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* quota */
    }
    this.dirty = false;
  }

  hasStudied(id: string): boolean {
    return this.studied.has(id);
  }

  hasMastered(id: string): boolean {
    return this.mastered.has(id);
  }

  /** 供回顾面板等 UI 只读枚举（冻结快照）。 */
  listStudiedIds(): readonly string[] {
    return Object.freeze([...this.studied]);
  }

  listMasteredIds(): readonly string[] {
    return Object.freeze([...this.mastered]);
  }

  /** 标记「已接触」（解锁下游前置可视化）。 */
  study(id: string): void {
    this.flushUnlock();
    const n = this.graph.getNode(id);
    if (!n || !n.unlockState) return;
    this.studied.add(id);
    this.explorationScore += 4;
    this.markDirty();
  }

  /** 测验或挑战通过后标记掌握。 */
  master(id: string): void {
    this.flushUnlock();
    const n = this.graph.getNode(id);
    if (!n || !n.unlockState) return;
    this.mastered.add(id);
    this.studied.add(id);
    this.explorationScore += 12;
    this.markDirty();
  }

  recordQuiz(quizId: string, score01: number): void {
    const prev = this.quizScores[quizId] ?? 0;
    this.quizScores[quizId] = Math.max(prev, Math.min(1, score01));
    if (score01 >= 0.72) this.challengeTier = Math.min(5, this.challengeTier + 1);
    this.markDirty();
  }

  getQuizScore(quizId: string): number {
    return this.quizScores[quizId] ?? 0;
  }

  grantAchievement(id: string): boolean {
    if (this.achievements.has(id)) return false;
    this.achievements.add(id);
    this.markDirty();
    return true;
  }

  hasAchievement(id: string): boolean {
    return this.achievements.has(id);
  }

  listAchievements(): string[] {
    return [...this.achievements];
  }

  /** 重新计算节点解锁（图谱突变时可调用）。 */
  flushUnlock(): void {
    this.unlock.apply(this.graph, this);
  }

  snapshotCounts(graph: KnowledgeGraph): {
    unlocked: number;
    total: number;
    studied: number;
    mastered: number;
  } {
    let unlocked = 0;
    let mastered = 0;
    for (const n of graph.nodes) {
      if (n.unlockState) unlocked++;
      if (this.hasMastered(n.id)) mastered++;
    }
    return {
      unlocked,
      total: graph.nodes.length,
      studied: this.studied.size,
      mastered,
    };
  }

  snapshotMetrics(graph: KnowledgeGraph): { mastered: number; explored: number } {
    let mastered = 0;
    for (const n of graph.nodes) {
      if (this.hasMastered(n.id)) mastered++;
    }
    return { mastered, explored: this.explorationScore };
  }

  private markDirty(): void {
    this.dirty = true;
    this.flushUnlock();
    this.syncAppState();
    this.persist();
  }

  private syncAppState(): void {
    const counts = this.snapshotCounts(this.graph);
    const pathProgress = LearningPath.progress01(this.mastered);
    const nextId = LearningPath.nextTarget(this.mastered);
    const nextLabel = nextId ? this.graph.getNode(nextId)?.title ?? nextId : null;

    this.state.patch((s) => {
      s.learning.pathProgress01 = pathProgress;
      s.learning.unlockedRatio = counts.total ? counts.unlocked / counts.total : 0;
      s.learning.studiedCount = counts.studied;
      s.learning.masteredCount = counts.mastered;
      s.learning.challengeTier = this.challengeTier;
      s.learning.nextPathNodeLabel = nextLabel;
      s.learning.explorationScore = this.explorationScore;
    });
  }

  disposeFlush(): void {
    if (this.dirty) this.persist();
  }
}
