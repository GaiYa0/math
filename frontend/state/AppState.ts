import type { AnimationSnapshot } from './AnimationState.js';
import type { InteractionSnapshot } from './InteractionState.js';
import type { SceneMetaSnapshot } from './SceneState.js';

/** 实验区曲线由 Bézier 控制点驱动，或由参数方程离散采样驱动（与 WASM DiscreteHost 对齐）。 */
export type CurveDrivingMode = 'bezier' | 'discrete';

/** Bézier / WASM 镜像的运行态摘要（不包含大批量顶点缓冲）。 */
export interface CurveRuntimeState {
  revision: number;
  sampleCount: number;
}

/** 简化相机状态（后续章节对齐视图矩阵）。 */
export interface CameraState {
  cx: number;
  cy: number;
  zoom: number;
}

/** 虚拟滚动叙事状态（非 scrollTop；由 ScrollManager RAF 回路写入）。 */
export interface ScrollSnapshot {
  progress: number;
  velocity: number;
  direction: -1 | 0 | 1;
  segmentIndex: number;
  segmentLocal: number;
}

export type UiDensity = 'full' | 'compact';

/** Phase 7：学习 / 图谱 HUD 镜像（由 ProgressTracker 写入）。 */
export interface LearningHudSnapshot {
  pathProgress01: number;
  unlockedRatio: number;
  studiedCount: number;
  masteredCount: number;
  challengeTier: number;
  nextPathNodeLabel: string | null;
  explorationScore: number;
}

export interface UiChromeState {
  /** 调试画布开关（FPS overlay）。 */
  showDebugOverlay: boolean;
  /** Intro 已关闭。 */
  introDismissed: boolean;
  /** 新手引导完成。 */
  guideDone: boolean;
  /** 响应式密度（HUD / 粒子降级）。 */
  density: UiDensity;
  /** HUD 高级数学信息展开。 */
  hudMathExpanded: boolean;
  /** 底部参数坞（参数轨道 + 公式预览）是否展开；收起后仅保留把手条。 */
  paramDockExpanded: boolean;
  /** 左侧合并 HUD 是否展开（收起后仅保留顶部把手）。 */
  leftHudExpanded: boolean;
  /** 热力对比度增益（1 = 默认）。 */
  heatIntensity: number;
  /** 实验区：Bézier 拖柄 vs 参数方程 WASM 离散曲线。 */
  curveDrivingMode: CurveDrivingMode;
  /** 最近一次「应用到预览链」或 WASM 报错提示（空串表示无）。 */
  paramFormulaHint: string;
  paramFormulaHintIsError: boolean;
}

/** Application 根快照 —— 单向数据流的单一真相来源。 */
export interface AppStateSnapshot {
  currentSceneId: string | null;
  curve: CurveRuntimeState;
  interaction: InteractionSnapshot;
  animation: AnimationSnapshot;
  sceneMeta: SceneMetaSnapshot;
  ui: UiChromeState;
  camera: CameraState;
  scroll: ScrollSnapshot;
  learning: LearningHudSnapshot;
}

export function createDefaultAppState(): AppStateSnapshot {
  return {
    currentSceneId: null,
    curve: { revision: 0, sampleCount: 96 },
    interaction: {
      dragging: false,
      pointerNormalized: null,
      hoverControlIndex: null,
      hoverNearCurve: false,
      curveHoverT: null,
      pointerCss: null,
    },
    animation: {
      globalTime: 0,
      reducedMotion:
        typeof matchMedia !== 'undefined' &&
        matchMedia('(prefers-reduced-motion: reduce)').matches,
      speed: 1,
    },
    sceneMeta: {
      pendingId: null,
      transitionBudgetMs: 420,
    },
    ui: {
      showDebugOverlay: false,
      introDismissed: false,
      guideDone: false,
      density: 'full',
      hudMathExpanded: true,
      paramDockExpanded: true,
      leftHudExpanded: true,
      heatIntensity: 1,
      curveDrivingMode: 'bezier',
      paramFormulaHint: '',
      paramFormulaHintIsError: false,
    },
    camera: { cx: 0, cy: 0, zoom: 1 },
    scroll: {
      progress: 0,
      velocity: 0,
      direction: 0,
      segmentIndex: 0,
      segmentLocal: 0,
    },
    learning: {
      pathProgress01: 0,
      unlockedRatio: 0,
      studiedCount: 0,
      masteredCount: 0,
      challengeTier: 1,
      nextPathNodeLabel: null,
      explorationScore: 0,
    },
  };
}
