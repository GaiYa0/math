import type { AppState, ChapterKey } from './types';

export type Action =
  | { type: 'nav/setChapter'; chapter: ChapterKey }
  | { type: 'nav/setScrollAnchor'; anchorId: string | null }
  | { type: 'nav/markChapterComplete'; chapter: ChapterKey }
  | { type: 'curve/setControlFlat'; controlFlat: Float64Array }
  | { type: 'curve/setControlPoint'; index: number; x: number; y: number }
  | { type: 'curve/setSampleCount'; count: number }
  | { type: 'curve/bumpRevision' }
  | { type: 'math/setSamples'; packed: Float32Array; oscCenters: Float32Array; revision: number }
  | { type: 'anim/tick'; dt: number }
  | { type: 'anim/setSectionProgress'; sectionId: string; t: number }
  | { type: 'interaction/setPointerWorld'; x: number | null; y: number | null }
  | { type: 'interaction/setDragging'; index: number | null }
  | { type: 'interaction/setHover'; index: number | null }
  | { type: 'interaction/setSliderT'; t: number }
  | { type: 'camera/set'; partial: Partial<Pick<AppState['camera'], 'panX' | 'panY' | 'zoom'>> }
  | { type: 'ui/setBreakpoint'; breakpoint: AppState['ui']['breakpoint'] }
  | { type: 'ui/setReducedMotion'; value: boolean }
  | { type: 'knowledge/load'; payload: Pick<AppState['knowledge'], 'nodes' | 'edges'> }
  | { type: 'knowledge/setCurrentNode'; id: string }
  | { type: 'knowledge/quizIncrement' }
  | { type: 'render/markDirty'; bits: number }
  | { type: 'render/clearDirty'; bits: number };
