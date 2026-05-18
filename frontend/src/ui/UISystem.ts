import type { CoreEngine, EngineModule } from '@/core/CoreEngine';
import type { ChapterKey } from '@/state/types';

const CHAPTERS: { key: ChapterKey; label: string }[] = [
  { key: 'hero', label: '引导' },
  { key: 'intuition', label: '直觉' },
  { key: 'lab', label: '实验' },
  { key: 'analysis', label: '分析' },
  { key: 'frenet', label: 'Frenet' },
  { key: 'application', label: '应用' },
  { key: 'graph', label: '图谱' },
  { key: 'quiz', label: '测验' },
  { key: 'summary', label: '总结' },
];

export class UISystem implements EngineModule {
  readonly id = 'ui';

  onAttach(core: CoreEngine): void {
    const nav = document.getElementById('chapter-nav');
    if (nav) {
      nav.replaceChildren();
      for (const { key, label } of CHAPTERS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = label;
        btn.dataset.chapter = key;
        btn.addEventListener('click', () => {
          document.getElementById(`space-${key}`)?.scrollIntoView({
            behavior: core.getState().ui.reducedMotion ? 'auto' : 'smooth',
          });
        });
        nav.appendChild(btn);
      }
    }

    core.subscribe(() => {
      const cur = core.getState().navigation.currentChapter;
      nav?.querySelectorAll('button').forEach((b) => {
        const el = b as HTMLButtonElement;
        el.dataset.active = el.dataset.chapter === cur ? 'true' : 'false';
      });
    });

    const scrub = document.getElementById('scrub-t') as HTMLInputElement | null;
    if (scrub) {
      scrub.valueAsNumber = core.getState().interaction.sliderT;
      let scrubRaf = 0;
      scrub.addEventListener(
        'input',
        () => {
          if (scrubRaf) cancelAnimationFrame(scrubRaf);
          scrubRaf = requestAnimationFrame(() => {
            scrubRaf = 0;
            core.dispatch({ type: 'interaction/setSliderT', t: scrub.valueAsNumber });
          });
        },
        { passive: true },
      );
      core.subscribe(() => {
        const t = core.getState().interaction.sliderT;
        if (Math.abs(scrub.valueAsNumber - t) > 1e-4) scrub.valueAsNumber = t;
      });
    }

    const quizStatus = document.getElementById('quiz-status');
    quizStatus?.addEventListener('click', () => {
      core.dispatch({ type: 'knowledge/quizIncrement' });
    });

    core.subscribe(() => {
      if (quizStatus) {
        quizStatus.style.pointerEvents = 'auto';
        quizStatus.textContent = `点击记录正确次数：${core.getState().knowledge.quizCorrect}`;
      }
    });

    const mq = window.matchMedia('(max-width: 720px)');
    const applyBp = () =>
      core.dispatch({
        type: 'ui/setBreakpoint',
        breakpoint: mq.matches ? 'sm' : window.matchMedia('(max-width: 1080px)').matches ? 'md' : 'lg',
      });
    mq.addEventListener('change', applyBp);
    applyBp();
  }
}
