import type { CoreEngine, EngineModule } from '@/core/CoreEngine';
import type { ChapterKey } from '@/state/types';

const SECTION_IDS: ChapterKey[] = [
  'hero',
  'intuition',
  'lab',
  'analysis',
  'frenet',
  'application',
  'graph',
  'quiz',
  'summary',
];

export class AnimationEngine implements EngineModule {
  readonly id = 'animation';
  private observer: IntersectionObserver | null = null;
  private ro: ResizeObserver | null = null;

  constructor(private root: HTMLElement) {}

  onAttach(core: CoreEngine): void {
    const opts: IntersectionObserverInit = {
      root: null,
      threshold: [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.96, 1],
    };

    this.observer = new IntersectionObserver((entries) => {
      const reduced = core.getState().ui.reducedMotion;
      for (const e of entries) {
        const id = e.target.id;
        const t = reduced ? (e.isIntersecting ? 1 : 0) : e.intersectionRatio;
        core.dispatch({ type: 'anim/setSectionProgress', sectionId: id, t });
      }

      let best: { key: ChapterKey; score: number } | null = null;
      for (const key of SECTION_IDS) {
        const sid = `space-${key}`;
        const score = core.getState().animation.scrollProgressBySection[sid] ?? 0;
        if (!best || score > best.score) best = { key, score };
      }
      if (best && best.score > 0.15 && core.getState().navigation.currentChapter !== best.key) {
        core.dispatch({ type: 'nav/setChapter', chapter: best.key });
        core.dispatch({ type: 'nav/setScrollAnchor', anchorId: `space-${best.key}` });
      }
    }, opts);

    for (const key of SECTION_IDS) {
      const el = document.getElementById(`space-${key}`);
      if (el) this.observer.observe(el);
    }

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = () =>
      core.dispatch({ type: 'ui/setReducedMotion', value: mq.matches });
    mq.addEventListener('change', onMq);
    this.detachMq = () => mq.removeEventListener('change', onMq);

    this.ro = new ResizeObserver(() => {
      core.dispatch({ type: 'render/markDirty', bits: (1 << 0) | (1 << 5) });
    });
    this.ro.observe(this.root);
  }

  private detachMq: (() => void) | null = null;

  onDetach(): void {
    this.observer?.disconnect();
    this.ro?.disconnect();
    this.detachMq?.();
  }
}
