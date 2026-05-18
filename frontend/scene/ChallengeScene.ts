import { BaseScene, type SceneHostContext } from './BaseScene.js';
import { HOST_IDS } from '../scripts/config.js';
import { FeedbackEngine, type FeedbackPayload } from '../learning/interactive/FeedbackEngine.js';
import type { ChallengeRound } from '../learning/interactive/ChallengeSystem.js';

/** 分层数学挑战：题库轮转 + 即时反馈模态。 */
export class ChallengeScene extends BaseScene {
  private mount: HTMLElement | null = null;
  private round: ChallengeRound | null = null;

  constructor(host: SceneHostContext) {
    super(host);
  }

  override init(): void {}

  override onEnter(): void {
    this.host.render.configurePointerTargets({ graph: false, interaction: false });
    const sr = document.getElementById(HOST_IDS.sceneRoot);
    if (!sr) return;

    const wrap = document.createElement('div');
    wrap.className = 'cs-challenge-scene';
    wrap.innerHTML = `
      <div class="cs-challenge-scene__panel cs-panel-shell cs-fx-glow-border">
        <header class="cs-panel-head"><span class="cs-type-caption">挑战 · Tier ${this.host.learning.progress.challengeTier}</span></header>
        <div class="cs-panel-body" data-body></div>
      </div>`;
    sr.appendChild(wrap);
    this.mount = wrap;
    this.nextRound();
  }

  private nextRound(): void {
    if (!this.mount) return;
    const tier = this.host.learning.progress.challengeTier;
    this.round = this.host.learning.challenges.buildRound(tier);
    const body = this.mount.querySelector('[data-body]') as HTMLElement;
    body.innerHTML = '';

    const prompt = document.createElement('p');
    prompt.className = 'cs-type-body';
    prompt.style.lineHeight = '1.55';
    prompt.textContent = this.round.prompt;
    body.appendChild(prompt);

    if (this.round.choices && this.round.evalChoice) {
      this.round.choices.forEach((label, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cs-ui-btn';
        b.style.marginRight = '8px';
        b.style.marginTop = '8px';
        b.textContent = label;
        b.addEventListener('click', () => this.submitMcq(i));
        body.appendChild(b);
      });
    } else if (this.round.evalNumeric) {
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.step = 'any';
      inp.className = 'cs-ui-math-input__ta';
      inp.placeholder = '输入当前估计的平均 κ';
      inp.style.marginTop = '10px';
      inp.style.width = 'min(280px,88vw)';
      body.appendChild(inp);
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'cs-ui-btn cs-ui-btn--primary';
      go.style.marginTop = '12px';
      go.textContent = '提交';
      go.addEventListener('click', () => {
        const v = Number(inp.value);
        this.submitNumeric(Number.isFinite(v) ? v : 0);
      });
      body.appendChild(go);
    }

    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'cs-ui-btn';
    skip.style.marginTop = '14px';
    skip.textContent = '换一题';
    skip.addEventListener('click', () => this.nextRound());
    body.appendChild(skip);
  }

  private submitMcq(idx: number): void {
    const round = this.round;
    if (!round) return;
    const res = this.host.learning.challenges.submit(round, { choice: idx });
    const fb = FeedbackEngine.forQuiz(
      res.passed,
      res.passed ? '选项与曲率几何直觉一致。' : '回顾曲线弯曲程度与 κ 的单调关系。',
    );
    this.showFeedback(fb);
    if (res.passed) this.rewardTier();
    this.nextRound();
  }

  private submitNumeric(val: number): void {
    const round = this.round;
    if (!round || !round.evalNumeric) return;
    const res = this.host.learning.challenges.submit(round, { numeric: val });
    const target = 0.35 + Math.min(5, this.host.learning.progress.challengeTier) * 0.06;
    const fb = FeedbackEngine.forCurvature(val, target);
    if (res.passed) {
      this.showFeedback(FeedbackEngine.forQuiz(true, fb.detail));
      this.rewardTier();
    } else this.showFeedback(fb);
    this.nextRound();
  }

  private rewardTier(): void {
    const t = this.host.learning.progress.challengeTier;
    const ids = ['derivative', 'curvature-definition', 'frenet-frame', 'curvature-application', 'space-curve'];
    const id = ids[Math.min(ids.length - 1, Math.max(0, t - 1))]!;
    this.host.learning.progress.master(id);
  }

  private showFeedback(fb: FeedbackPayload): void {
    const box = document.createElement('div');
    box.className = 'cs-type-body';
    box.style.lineHeight = '1.5';
    box.innerHTML = `<strong>${fb.title}</strong><br/><span style="opacity:0.88">${fb.detail}</span>`;
    this.host.ui.modal.open(box);
    window.setTimeout(() => this.host.ui.modal.close(), 2600);
  }

  override onExit(): void {
    this.mount?.remove();
    this.mount = null;
    this.round = null;
  }
}
