import { DEFAULT_SECTIONS } from './SectionNavigator.js';
import type { ScrollTimeline } from '../../interaction/scroll/ScrollTimeline.js';
import type { SceneNavigator } from '../../interaction/scroll/SceneNavigator.js';

/** 沉浸式悬浮菜单（FAB）：与右侧常驻导航互斥数据源时的唯一导航入口。 */
export class FloatingMenu {
  readonly el: HTMLElement;
  private open = false;
  private readonly sheet: HTMLElement;
  private readonly sceneButtons = new Map<string, HTMLButtonElement>();

  constructor(
    private readonly timeline: ScrollTimeline,
    private readonly navigator: SceneNavigator,
  ) {
    const root = document.createElement('div');
    root.className = 'cs-float-menu';

    const fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'cs-float-menu__fab cs-panel-shell';
    fab.textContent = '☰';
    fab.title = '切换数学幕';
    fab.setAttribute('aria-expanded', 'false');

    const sheet = document.createElement('div');
    sheet.className = 'cs-float-menu__sheet cs-panel-shell';
    sheet.style.opacity = '0';
    sheet.style.pointerEvents = 'none';
    sheet.style.transform = 'translate3d(0, 12px, 0) scale(0.96)';
    sheet.style.transition =
      'opacity var(--cs-duration-mid) var(--cs-ease-out-expo), transform var(--cs-duration-mid) var(--cs-ease-spring)';

    for (const s of DEFAULT_SECTIONS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cs-float-menu__link';
      b.textContent = s.label;
      b.title = s.hint;
      b.setAttribute('aria-label', `${s.label}：${s.hint}`);
      b.addEventListener('click', () => {
        this.navigator.scrollToScene(this.timeline, s.id);
        this.toggle(false);
      });
      sheet.appendChild(b);
      this.sceneButtons.set(s.id, b);
    }

    fab.addEventListener('click', () => this.toggle(!this.open));

    root.appendChild(sheet);
    root.appendChild(fab);
    this.el = root;
    this.sheet = sheet;
  }

  setActive(sceneId: string | null): void {
    for (const [id, btn] of this.sceneButtons) {
      btn.dataset.active = id === sceneId ? 'true' : 'false';
    }
  }

  private toggle(v: boolean): void {
    this.open = v;
    const fab = this.el.querySelector('.cs-float-menu__fab')!;
    fab.setAttribute('aria-expanded', v ? 'true' : 'false');
    this.sheet.style.opacity = v ? '1' : '0';
    this.sheet.style.pointerEvents = v ? 'auto' : 'none';
    this.sheet.style.transform = v ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(0, 12px, 0) scale(0.96)';
  }
}
