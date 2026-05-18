import type { CoreEngine } from '@/core/CoreEngine';

/** Scene hooks: force full repaint when narrative chapter changes. */
export function registerSceneHooks(core: CoreEngine): void {
  let prev = core.getState().navigation.currentChapter;
  core.subscribe(() => {
    const next = core.getState().navigation.currentChapter;
    if (next !== prev) {
      core.dispatch({ type: 'nav/markChapterComplete', chapter: prev });
      prev = next;
      core.dispatch({ type: 'render/markDirty', bits: 0xffff });
    }
  });
}
