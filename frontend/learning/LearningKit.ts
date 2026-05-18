import type { EventBus } from '../core/EventBus.js';
import type { StateManager } from '../core/StateManager.js';
import { KnowledgeGraph } from '../knowledge/graph/KnowledgeGraph.js';
import { GraphLayout } from '../knowledge/graph/GraphLayout.js';
import { GraphState } from '../knowledge/graph/GraphState.js';
import { KnowledgeUnlock } from './path/KnowledgeUnlock.js';
import { GraphInteraction } from '../knowledge/render/GraphInteraction.js';
import { GraphRenderer } from '../knowledge/render/GraphRenderer.js';
import { ChallengeSystem } from './interactive/ChallengeSystem.js';
import { ExperimentTask } from './interactive/ExperimentTask.js';
import { InteractiveLesson } from './interactive/InteractiveLesson.js';
import { AchievementSystem } from './game/AchievementSystem.js';
import { ExplorationProgress } from './game/ExplorationProgress.js';
import { RewardTracker } from './game/RewardTracker.js';
import { PathManager } from './path/PathManager.js';
import { ProgressTracker } from './path/ProgressTracker.js';
import { QuizEngine } from './quiz/QuizEngine.js';

/**
 * Phase 7 聚合入口 —— Application 一次性装配注入 Scene。
 */
export class LearningKit {
  readonly graph: KnowledgeGraph;
  readonly graphState: GraphState;
  readonly layout: GraphLayout;
  readonly renderer: GraphRenderer;
  readonly interaction: GraphInteraction;
  readonly progress: ProgressTracker;
  readonly path: PathManager;
  readonly quiz: QuizEngine;
  readonly challenges: ChallengeSystem;
  readonly achievements: AchievementSystem;
  readonly rewards: RewardTracker;
  readonly exploration: ExplorationProgress;
  readonly lesson: InteractiveLesson;

  /** L3 演示：`scene:transition` → experiment 后由宿主投递 EventBus。 */
  pendingExperimentDemoPresetId: string | null = null;

  private achCooldown = 0;

  constructor(
    events: EventBus,
    state: StateManager,
  ) {
    void events;
    this.graph = KnowledgeGraph.createCourseGraph();
    const cycles = KnowledgeUnlock.detectCycles(this.graph);
    if (cycles.length > 0) {
      console.warn('[LearningKit] knowledge graph cycles detected', cycles);
    }

    this.graphState = new GraphState();
    this.layout = new GraphLayout();
    this.renderer = new GraphRenderer();
    this.renderer.rebuildBatch(this.graph);
    this.layout.applyRadialSeed(this.graph.nodes, this.graph.edges, 280);
    this.layout.setKind('force');

    this.interaction = new GraphInteraction();
    this.progress = new ProgressTracker(events, state, this.graph);
    this.path = new PathManager(this.graph, this.progress);
    this.quiz = new QuizEngine(this.progress);
    this.challenges = new ChallengeSystem(this.quiz, this.progress);
    this.achievements = new AchievementSystem();
    this.rewards = new RewardTracker(this.progress);
    this.exploration = new ExplorationProgress(this.progress);
    this.lesson = InteractiveLesson.curvatureTrack();
  }

  readonly experimentTask = ExperimentTask;

  /** 图谱幕物理帧：力导向 + 漂移。 */
  tickGraphLayout(dt: number, globalTime: number): void {
    this.renderer.tickLayout(this.layout, this.graph, dt, globalTime);
    const activeId = this.graphState.activeNodeId;
    if (activeId) {
      const n = this.graph.getNode(activeId);
      if (n) this.renderer.camera.focusOn(n.position.x, n.position.y, 1.15);
    }
    this.achCooldown -= dt;
    if (this.achCooldown <= 0) {
      this.achievements.tick(this.progress, this.graph);
      this.achCooldown = 2.6;
    }
  }

  queueExperimentDemo(presetId: string): void {
    this.pendingExperimentDemoPresetId = presetId;
  }

  takePendingExperimentDemoPreset(): string | null {
    const id = this.pendingExperimentDemoPresetId;
    this.pendingExperimentDemoPresetId = null;
    return id;
  }

  dispose(): void {
    this.progress.disposeFlush();
  }
}
