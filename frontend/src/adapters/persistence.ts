import type { CoreEngine } from '@/core/CoreEngine';

const STORAGE_KEY = 'curvature-space-state-v1';

export function hydrateFromStorage(core: CoreEngine): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw) as {
      controlFlat?: number[];
      chapter?: string;
      sliderT?: number;
    };
    if (Array.isArray(data.controlFlat) && data.controlFlat.length === 8) {
      core.dispatch({
        type: 'curve/setControlFlat',
        controlFlat: Float64Array.from(data.controlFlat),
      });
    }
    if (typeof data.sliderT === 'number') {
      core.dispatch({ type: 'interaction/setSliderT', t: data.sliderT });
    }
    if (typeof data.chapter === 'string') {
      const el = document.getElementById(`space-${data.chapter}`);
      queueMicrotask(() => el?.scrollIntoView({ behavior: 'auto' }));
    }
  } catch {
    /* ignore */
  }
}

export function wirePersistence(core: CoreEngine): void {
  let timer = 0;
  core.subscribe(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const s = core.getState();
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          controlFlat: Array.from(s.curve.controlFlat),
          chapter: s.navigation.currentChapter,
          sliderT: s.interaction.sliderT,
        }),
      );
    }, 250);
  });
}
