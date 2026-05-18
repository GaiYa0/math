import katex from 'katex';
import 'katex/dist/katex.min.css';

/**
 * 参数方程预览（KaTeX）+ 「应用到预览链」触发宿主采样写入 WASM。
 */
export class MathInput {
  readonly el: HTMLElement;
  private readonly xt: HTMLTextAreaElement;
  private readonly yt: HTMLTextAreaElement;
  private readonly preview: HTMLElement;
  private readonly status: HTMLElement;

  constructor(
    private readonly onApply: (xTex: string, yTex: string) => void,
    private readonly onTexInput?: () => void,
  ) {
    const wrap = document.createElement('div');
    wrap.className = 'cs-ui-math-input cs-panel-shell';
    wrap.innerHTML = `
      <header class="cs-panel-head"><span class="cs-type-caption">Param preview</span></header>
      <div class="cs-panel-body">
        <p class="cs-type-caption" style="margin:0 0 8px;">x(t), y(t) · 支持 sin/cos/tan、sqrt/abs/exp/log、pi、e、t 与四则幂运算（LaTeX 可写 \\sin t 等）</p>
        <textarea class="cs-ui-math-input__ta" rows="2" data-x></textarea>
        <textarea class="cs-ui-math-input__ta" rows="2" data-y></textarea>
        <div class="cs-katex-block" data-kx style="margin-top:10px;min-height:48px"></div>
        <p class="cs-type-caption" data-st style="margin-top:8px;"></p>
        <button type="button" class="cs-ui-btn" data-apply>应用到预览链</button>
      </div>`;
    this.el = wrap;
    this.xt = wrap.querySelector('[data-x]') as HTMLTextAreaElement;
    this.yt = wrap.querySelector('[data-y]') as HTMLTextAreaElement;
    this.preview = wrap.querySelector('[data-kx]')!;
    this.status = wrap.querySelector('[data-st]')!;
    this.xt.value = '\\cos t';
    this.yt.value = '\\sin t';
    this.renderKaTeX();
    const apply = wrap.querySelector('[data-apply]')!;
    apply.addEventListener('click', () => {
      this.renderKaTeX();
      this.onApply(this.xt.value.trim(), this.yt.value.trim());
    });
    const onIn = (): void => {
      this.renderKaTeX();
      this.onTexInput?.();
    };
    this.xt.addEventListener('input', onIn);
    this.yt.addEventListener('input', onIn);
  }

  setFormulaHint(text: string, isError: boolean): void {
    this.status.textContent = text;
    this.status.style.color = isError ? 'rgba(255, 150, 150, 0.95)' : '';
  }

  private renderKaTeX(): void {
    const tex = `\\begin{cases} x(t) = ${this.xt.value || '0'} \\\\ y(t) = ${this.yt.value || '0'} \\end{cases}`;
    try {
      katex.render(tex, this.preview, { displayMode: true, throwOnError: false });
    } catch {
      this.preview.textContent = tex;
    }
  }
}
