import type { AppState } from './types';

export function selectScrollProgress(state: AppState, sectionDomId: string): number {
  return state.animation.scrollProgressBySection[sectionDomId] ?? 0;
}

export function selectPackedSamples(state: AppState): Float32Array | null {
  return state.mathResults.packed;
}

export function selectOscCenters(state: AppState): Float32Array | null {
  return state.mathResults.oscCenters;
}
