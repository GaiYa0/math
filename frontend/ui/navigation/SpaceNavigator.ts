import type { SpaceKit } from '../../core/SpaceInteractionModule.js';
import { HOST_IDS } from '../../scripts/config.js';
import { ProgressIndicator } from './ProgressIndicator.js';
import { FloatingMenu } from './FloatingMenu.js';
import { DEFAULT_SECTIONS, SectionNavigator } from './SectionNavigator.js';

const CAPTIONS: Record<string, string> = {
  hero: '穿越 · 曲率空间',
  curvature: '感知 · 曲率演化',
  experiment: '沉浸 · Bézier 实验室',
  frenet: '追踪 · Frenet 标架',
  graph: '联结 · 知识星系',
  learning: '研习 · 叙事轨道',
  challenge: '试炼 · 动态题库',
};

/** 数学空间导航 UI：进度条 + 左上角 FAB（幕切换）+ 右侧竖条幕导航。 */
export class MathSpaceNavigator {
  private readonly progress: ProgressIndicator;
  private readonly floating: FloatingMenu;
  private readonly sections: SectionNavigator;
  private unsub: (() => void) | null = null;

  constructor(private readonly kit: SpaceKit) {
    this.progress = new ProgressIndicator();
    this.floating = new FloatingMenu(kit.scrollTimeline, kit.navigator);
    this.sections = new SectionNavigator(DEFAULT_SECTIONS, kit.scrollTimeline, kit.navigator);
  }

  mount(uiRoot: HTMLElement): void {
    const dock = document.createElement('div');
    dock.id = HOST_IDS.navChrome;
    dock.className = 'cs-space-nav cs-layout-nav-cluster';
    dock.style.pointerEvents = 'none';

    const top = document.createElement('div');
    top.className = 'cs-nav-top';
    top.style.cssText =
      'position:absolute;top:12px;left:50%;transform:translateX(-50%);width:min(440px,82vw);pointer-events:none;';
    top.appendChild(this.progress.el);

    const fabWrap = document.createElement('div');
    fabWrap.className = 'cs-float-menu-anchor';
    fabWrap.style.cssText =
      'position:absolute;left:18px;top:96px;pointer-events:auto;';
    fabWrap.appendChild(this.floating.el);

    const railWrap = document.createElement('div');
    railWrap.className = 'cs-section-nav-anchor';
    railWrap.style.cssText =
      'position:absolute;right:18px;top:96px;pointer-events:auto;';
    railWrap.appendChild(this.sections.el);

    dock.appendChild(top);
    dock.appendChild(fabWrap);
    dock.appendChild(railWrap);
    uiRoot.appendChild(dock);

    this.unsub = () => dock.remove();
  }

  refresh(sceneId: string | null, progress: number, learningCaption?: string): void {
    const cap = (sceneId && CAPTIONS[sceneId]) ?? '探索数学空间';
    this.progress.update(progress, cap, learningCaption);
    this.floating.setActive(sceneId);
    this.sections.setActive(sceneId);
  }

  dispose(): void {
    if (this.unsub) this.unsub();
    this.unsub = null;
  }
}
