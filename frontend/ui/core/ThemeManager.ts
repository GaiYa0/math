/**
 * 语义主题：`data-cs-theme` 预留日夜切换（当前仅 dark-lab）。
 */
export class ThemeManager {
  constructor(private readonly root: HTMLElement) {}

  setScheme(mode: 'dark-lab' | 'dark-contrast'): void {
    this.root.dataset.csTheme = mode;
  }

  syncReducedMotion(reduced: boolean): void {
    this.root.dataset.csReducedMotion = reduced ? 'true' : 'false';
  }
}
