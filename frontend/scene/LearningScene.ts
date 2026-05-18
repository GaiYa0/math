import katex from 'katex';
import 'katex/dist/katex.min.css';
import { BaseScene, type SceneHostContext } from './BaseScene.js';
import { HOST_IDS, SCENE_IDS } from '../scripts/config.js';
import { learningDemoSvgForPreset } from '../ui/illustrations/learningDemoSvgs.js';
import { LEARNING_PART_LABELS, type SceneId } from '../learning/interactive/InteractiveLesson.js';

function sceneLinkLabel(id: SceneId): string {
  switch (id) {
    case SCENE_IDS.experiment:
      return '去看实验区演示';
    case SCENE_IDS.graph:
      return '打开知识星系';
    case SCENE_IDS.curvature:
      return '前往曲率叙事幕';
    case SCENE_IDS.frenet:
      return '前往 Frenet 幕';
    case SCENE_IDS.hero:
      return '返回扉页';
    case SCENE_IDS.challenge:
      return '前往试炼';
    case SCENE_IDS.learning:
      return '停留学习轨';
    default:
      return `前往 ${id}`;
  }
}

/** 叙事化学习幕：分步讲解 + 图谱 / 实验区联动 + L2/L3 演示挂钩。 */
export class LearningScene extends BaseScene {
  private rootEl: HTMLElement | null = null;
  /** 滚轮在内层滚动时阻断冒泡，避免 PointerManager 驱动全局叙事滚动。 */
  private wheelCaptureProgress: ((ev: WheelEvent) => void) | null = null;

  constructor(host: SceneHostContext) {
    super(host);
  }

  override init(): void {}

  override onEnter(): void {
    this.host.render.configurePointerTargets({ graph: false, interaction: false });
    const sr = document.getElementById(HOST_IDS.sceneRoot);
    if (!sr) return;
    const L = this.host.learning;
    const el = document.createElement('div');
    el.className = 'cs-learning-scene';
    el.innerHTML = `
      <div class="cs-learning-scene__panel cs-panel-shell cs-fx-glow-border">
        <header class="cs-panel-head"><span class="cs-type-caption">学习轨道</span></header>
        <div class="cs-panel-body cs-learning-scene__body">
          <main class="cs-learning-scene__main">
            <div class="cs-learning-scene__stepmeta cs-type-caption" data-step-meta></div>
            <progress class="cs-learning-scene__progress" data-progress max="100" value="1"></progress>
            <h2 class="cs-type-display cs-learning-scene__title" data-title></h2>
            <p class="cs-type-body cs-learning-scene__bodytext" data-body></p>
            <div class="cs-katex-block cs-learning-scene__katex" data-katex-wrap hidden>
              <div data-katex></div>
            </div>
            <details class="cs-learning-scene__deepdive" data-deep-wrap hidden>
              <summary class="cs-type-caption">延伸阅读</summary>
              <p class="cs-type-body" data-deep></p>
            </details>
            <div class="cs-learning-scene__demo" data-l2-demo hidden></div>
            <div class="cs-learning-scene__actions">
              <button type="button" class="cs-ui-btn cs-ui-btn--primary" data-next>下一小节</button>
              <button type="button" class="cs-ui-btn" data-exp>跃迁至实验区</button>
              <button type="button" class="cs-ui-btn" data-graph>返回知识星系</button>
            </div>
            <div class="cs-learning-scene__links cs-type-caption" data-rec-wrap hidden>
              <span class="cs-learning-scene__links-label">本节推荐</span>
              <div class="cs-learning-scene__links-row" data-rec-row></div>
            </div>
          </main>
        </div>
      </div>`;
    sr.appendChild(el);
    this.rootEl = el;

    const wheelOpts = { passive: true } as const;
    this.wheelCaptureProgress = (ev: WheelEvent) => {
      const sc = el;
      const dy = ev.deltaY;
      if (dy === 0) return;
      const { scrollTop, scrollHeight, clientHeight } = sc;
      const eps = 2;
      const canUp = scrollTop > eps;
      const canDown = scrollTop + clientHeight < scrollHeight - eps;
      if ((dy < 0 && canUp) || (dy > 0 && canDown)) {
        ev.stopPropagation();
      }
    };
    el.addEventListener('wheel', this.wheelCaptureProgress, wheelOpts);

    const q = <T extends HTMLElement>(sel: string) => el.querySelector(sel) as T;

    const syncKaTeX = (tex: string | undefined) => {
      const wrap = q('[data-katex-wrap]');
      const mount = q('[data-katex]');
      if (!tex?.trim()) {
        wrap.hidden = true;
        mount.innerHTML = '';
        return;
      }
      wrap.hidden = false;
      try {
        katex.render(tex.trim(), mount, { displayMode: true, throwOnError: false });
      } catch {
        mount.textContent = tex;
      }
    };

    const syncRecLinks = () => {
      const step = L.lesson.current();
      const wrap = q('[data-rec-wrap]');
      const row = q('[data-rec-row]');
      row.innerHTML = '';
      if (!step || (!step.linkScene && !step.linkGraphFocus)) {
        wrap.hidden = true;
        return;
      }
      wrap.hidden = false;

      const nav = this.host.space.navigator;

      if (step.linkScene) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cs-ui-btn cs-ui-btn--ghost';
        b.textContent = sceneLinkLabel(step.linkScene);
        b.addEventListener('click', () => {
          const cur = L.lesson.current();
          if (cur?.demo?.level === 'L3') L.queueExperimentDemo(cur.demo.presetId);
          nav.scrollToScene(this.host.space.scrollTimeline, step.linkScene!);
        });
        row.appendChild(b);
      }

      if (step.linkGraphFocus) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cs-ui-btn cs-ui-btn--ghost';
        b.textContent = '在图谱中查看';
        b.addEventListener('click', () => {
          L.graphState.pendingFocusNodeId = step.linkGraphFocus!;
          nav.scrollToScene(this.host.space.scrollTimeline, SCENE_IDS.graph);
        });
        row.appendChild(b);
      }
    };

    const syncL2 = () => {
      const step = L.lesson.current();
      const box = q('[data-l2-demo]');
      if (step?.demo?.level === 'L2') {
        const svg = learningDemoSvgForPreset(step.demo.presetId);
        if (svg) {
          box.hidden = false;
          box.innerHTML = svg;
          return;
        }
      }
      box.hidden = true;
      box.innerHTML = '';
    };

    const sync = () => {
      const step = L.lesson.current();
      const stepsLen = L.lesson.steps.length;
      const idx = L.lesson.currentStepIndex();

      q('[data-title]').textContent = step?.title ?? '—';
      q('[data-body]').textContent = step?.body ?? '';

      const part = step?.part;
      const partLabel = part ? LEARNING_PART_LABELS[part] : '';
      q('[data-step-meta]').textContent =
        stepsLen > 0
          ? partLabel
            ? `第 ${idx + 1} / ${stepsLen} 小节 · ${partLabel}`
            : `第 ${idx + 1} / ${stepsLen} 小节`
          : '—';

      const prog = q<HTMLProgressElement>('[data-progress]');
      prog.max = Math.max(1, stepsLen);
      prog.value = stepsLen ? idx + 1 : 0;

      syncKaTeX(step?.katexHint);

      const dw = q('[data-deep-wrap]');
      const dp = q('[data-deep]');
      if (step?.deepDive?.trim()) {
        dw.hidden = false;
        dp.textContent = step.deepDive;
      } else {
        dw.hidden = true;
        dp.textContent = '';
      }

      syncL2();
      syncRecLinks();
    };

    sync();

    q('[data-next]').addEventListener('click', () => {
      const cur = L.lesson.current();
      if (cur) {
        for (const id of cur.nodeIds) L.progress.study(id);
      }
      const ok = L.lesson.advance();
      if (!ok) L.lesson.reset();
      sync();
    });

    q('[data-exp]').addEventListener('click', () => {
      this.host.space.navigator.scrollToScene(this.host.space.scrollTimeline, SCENE_IDS.experiment);
    });

    q('[data-graph]').addEventListener('click', () => {
      this.host.space.navigator.scrollToScene(this.host.space.scrollTimeline, SCENE_IDS.graph);
    });
  }

  override onExit(): void {
    if (this.rootEl && this.wheelCaptureProgress) {
      this.rootEl.removeEventListener('wheel', this.wheelCaptureProgress);
      this.wheelCaptureProgress = null;
    }
    this.rootEl?.remove();
    this.rootEl = null;
  }
}
