import { SCENE_IDS } from '../../scripts/config.js';
import type { ScrollTimeline } from '../../interaction/scroll/ScrollTimeline.js';
import type { SceneNavigator } from '../../interaction/scroll/SceneNavigator.js';

export interface SectionNavSegment {
  id: string;
  label: string;
  /** 零基础提示：悬停 / aria 用 */
  hint: string;
}

export const DEFAULT_SECTIONS: SectionNavSegment[] = [
  { id: SCENE_IDS.hero, label: '引子', hint: '开场叙事与粒子场，滚轮继续。' },
  { id: SCENE_IDS.curvature, label: 'κ 场', hint: '看曲率强弱如何随曲线变化。' },
  { id: SCENE_IDS.experiment, label: '实验', hint: 'Bézier 控制点与底部参数坞。' },
  { id: SCENE_IDS.frenet, label: 'Frenet', hint: '切向与法向标架沿曲线运动。' },
  { id: SCENE_IDS.graph, label: '图谱', hint: '概念星系，缩放拖拽与节点探索。' },
  { id: SCENE_IDS.learning, label: '学习', hint: '分步叙事轨道，循序渐进。' },
  { id: SCENE_IDS.challenge, label: '试炼', hint: '小题巩固曲率直觉与分层挑战。' },
];

/** 垂直幕导航 —— 数学空间快速跳转（可被 FAB 复用数据）。 */
export class SectionNavigator {
  readonly el: HTMLElement;
  private buttons: HTMLButtonElement[] = [];

  constructor(
    segments: readonly SectionNavSegment[],
    private readonly timeline: ScrollTimeline,
    private readonly navigator: SceneNavigator,
  ) {
    const rail = document.createElement('nav');
    rail.className = 'cs-section-nav cs-panel-shell';
    rail.setAttribute('aria-label', 'Section');

    for (const s of segments) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cs-section-nav__btn';
      b.textContent = s.label;
      b.dataset.scene = s.id;
      b.title = s.hint;
      b.setAttribute('aria-label', `${s.label}：${s.hint}`);
      b.addEventListener('click', () => this.navigator.scrollToScene(this.timeline, s.id));
      rail.appendChild(b);
      this.buttons.push(b);
    }
    this.el = rail;
  }

  setActive(sceneId: string | null): void {
    for (const b of this.buttons) {
      b.dataset.active = b.dataset.scene === sceneId ? 'true' : 'false';
    }
  }
}
