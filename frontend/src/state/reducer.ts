import type { Action } from './actions';
import type { AppState } from './types';

function initialCurveFlat(): Float64Array {
  return new Float64Array([-220, -40, -90, 140, 90, -160, 210, 60]);
}

export function initialState(): AppState {
  return {
    navigation: {
      currentChapter: 'hero',
      scrollAnchorId: 'space-hero',
      completedChapters: [],
    },
    curve: {
      controlFlat: initialCurveFlat(),
      sampleCount: 96,
      curveKind: 0,
      revision: 0,
    },
    mathResults: {
      packed: null,
      oscCenters: null,
      revision: -1,
    },
    animation: {
      scrollProgressBySection: {},
      globalTime: 0,
      chapterTime: 0,
    },
    interaction: {
      draggingControlIndex: null,
      hoverControlIndex: null,
      pointerWorld: null,
      sliderT: 0.35,
    },
    camera: {
      panX: 0,
      panY: 0,
      zoom: 1,
    },
    ui: {
      panelOpen: {},
      breakpoint: 'lg',
      reducedMotion:
        typeof window !== 'undefined'
          ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
          : false,
    },
    knowledge: {
      nodes: [],
      edges: [],
      currentNodeId: '',
      unlockedIds: [],
      quizCorrect: 0,
    },
    renderDirty: 0xffff,
  };
}

export function rootReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'nav/setChapter':
      return {
        ...state,
        navigation: {
          ...state.navigation,
          currentChapter: action.chapter,
        },
        renderDirty: state.renderDirty | (1 << 5),
      };
    case 'nav/setScrollAnchor':
      return {
        ...state,
        navigation: { ...state.navigation, scrollAnchorId: action.anchorId },
      };
    case 'nav/markChapterComplete': {
      const set = new Set(state.navigation.completedChapters);
      set.add(action.chapter);
      return {
        ...state,
        navigation: {
          ...state.navigation,
          completedChapters: Array.from(set),
        },
      };
    }
    case 'curve/setControlFlat':
      return {
        ...state,
        curve: {
          ...state.curve,
          controlFlat: action.controlFlat.slice(),
          revision: state.curve.revision + 1,
        },
        renderDirty: state.renderDirty | ((1 << 1) | (1 << 2)),
      };
    case 'curve/setControlPoint': {
      const next = state.curve.controlFlat.slice();
      const i = action.index * 2;
      next[i] = action.x;
      next[i + 1] = action.y;
      return {
        ...state,
        curve: {
          ...state.curve,
          controlFlat: next,
          revision: state.curve.revision + 1,
        },
        renderDirty: state.renderDirty | ((1 << 1) | (1 << 2) | (1 << 3)),
      };
    }
    case 'curve/setSampleCount':
      return {
        ...state,
        curve: {
          ...state.curve,
          sampleCount: Math.max(8, Math.min(2048, action.count)),
          revision: state.curve.revision + 1,
        },
        renderDirty: state.renderDirty | (1 << 1),
      };
    case 'curve/bumpRevision':
      return {
        ...state,
        curve: { ...state.curve, revision: state.curve.revision + 1 },
        renderDirty: state.renderDirty | (1 << 1),
      };
    case 'math/setSamples':
      return {
        ...state,
        mathResults: {
          packed: action.packed,
          oscCenters: action.oscCenters,
          revision: action.revision,
        },
        renderDirty: state.renderDirty | ((1 << 1) | (1 << 2)),
      };
    case 'anim/tick': {
      const dt = action.dt;
      const chapter = state.navigation.currentChapter;
      const scrollT = state.animation.scrollProgressBySection[`space-${chapter}`] ?? 0;
      return {
        ...state,
        animation: {
          ...state.animation,
          globalTime: state.animation.globalTime + dt,
          chapterTime: state.ui.reducedMotion ? 0 : state.animation.chapterTime + dt * (0.25 + scrollT),
        },
      };
    }
    case 'anim/setSectionProgress': {
      const scrollProgressBySection = {
        ...state.animation.scrollProgressBySection,
        [action.sectionId]: action.t,
      };
      return {
        ...state,
        animation: { ...state.animation, scrollProgressBySection },
        renderDirty: state.renderDirty | ((1 << 0) | (1 << 1)),
      };
    }
    case 'interaction/setPointerWorld':
      return {
        ...state,
        interaction: {
          ...state.interaction,
          pointerWorld:
            action.x === null || action.y === null
              ? null
              : { x: action.x, y: action.y },
        },
        renderDirty: state.renderDirty | (1 << 3),
      };
    case 'interaction/setDragging':
      return {
        ...state,
        interaction: { ...state.interaction, draggingControlIndex: action.index },
        renderDirty: state.renderDirty | (1 << 3),
      };
    case 'interaction/setHover':
      return {
        ...state,
        interaction: { ...state.interaction, hoverControlIndex: action.index },
        renderDirty: state.renderDirty | (1 << 3),
      };
    case 'interaction/setSliderT':
      return {
        ...state,
        interaction: { ...state.interaction, sliderT: action.t },
        renderDirty: state.renderDirty | ((1 << 2) | (1 << 3)),
      };
    case 'camera/set':
      return {
        ...state,
        camera: { ...state.camera, ...action.partial },
        renderDirty: state.renderDirty | ((1 << 1) | (1 << 3)),
      };
    case 'ui/setBreakpoint':
      return {
        ...state,
        ui: { ...state.ui, breakpoint: action.breakpoint },
        renderDirty: state.renderDirty | (1 << 5),
      };
    case 'ui/setReducedMotion':
      return {
        ...state,
        ui: { ...state.ui, reducedMotion: action.value },
      };
    case 'knowledge/load':
      return {
        ...state,
        knowledge: {
          ...state.knowledge,
          nodes: action.payload.nodes,
          edges: action.payload.edges,
          unlockedIds: action.payload.nodes.map((n) => n.id),
          currentNodeId: action.payload.nodes[0]?.id ?? '',
        },
        renderDirty: state.renderDirty | ((1 << 4) | (1 << 5)),
      };
    case 'knowledge/setCurrentNode':
      return {
        ...state,
        knowledge: { ...state.knowledge, currentNodeId: action.id },
        renderDirty: state.renderDirty | ((1 << 4) | (1 << 5)),
      };
    case 'knowledge/quizIncrement':
      return {
        ...state,
        knowledge: {
          ...state.knowledge,
          quizCorrect: state.knowledge.quizCorrect + 1,
        },
      };
    case 'render/markDirty':
      return { ...state, renderDirty: state.renderDirty | action.bits };
    case 'render/clearDirty':
      return { ...state, renderDirty: state.renderDirty & ~action.bits };
    default:
      return state;
  }
}
