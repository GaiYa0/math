export type ChapterKey =
  | 'hero'
  | 'intuition'
  | 'lab'
  | 'analysis'
  | 'frenet'
  | 'application'
  | 'graph'
  | 'quiz'
  | 'summary';

export interface KnowledgeNode {
  id: string;
  label: string;
  chapter?: ChapterKey;
}

export interface CurveState {
  /** Flat length-8: x0,y0..x3,y3 */
  controlFlat: Float64Array;
  sampleCount: number;
  /** Mirrors `WasmCurveKind` */
  curveKind: number;
  revision: number;
}

export interface MathResultsState {
  packed: Float32Array | null;
  oscCenters: Float32Array | null;
  /** Last curve.revision consumed */
  revision: number;
}

export interface AnimationState {
  scrollProgressBySection: Record<string, number>;
  globalTime: number;
  chapterTime: number;
}

export interface InteractionState {
  draggingControlIndex: number | null;
  hoverControlIndex: number | null;
  pointerWorld: { x: number; y: number } | null;
  /** scrub parameter 0..1 */
  sliderT: number;
}

export interface NavigationState {
  currentChapter: ChapterKey;
  scrollAnchorId: string | null;
  completedChapters: ChapterKey[];
}

export interface CameraState {
  panX: number;
  panY: number;
  zoom: number;
}

export interface UiState {
  panelOpen: Record<string, boolean>;
  breakpoint: 'sm' | 'md' | 'lg';
  reducedMotion: boolean;
}

export interface KnowledgeState {
  nodes: KnowledgeNode[];
  edges: [string, string][];
  currentNodeId: string;
  unlockedIds: string[];
  quizCorrect: number;
}

export interface AppState {
  navigation: NavigationState;
  curve: CurveState;
  mathResults: MathResultsState;
  animation: AnimationState;
  interaction: InteractionState;
  camera: CameraState;
  ui: UiState;
  knowledge: KnowledgeState;
  /** Bitmask — see `DirtyFlag` */
  renderDirty: number;
}
