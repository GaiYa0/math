import { SCENE_IDS } from '../../scripts/config.js';

export interface ScrollSegment {
  readonly sceneId: string;
  /** 全局进度起点 ∈[0,1) */
  readonly start: number;
  /** 全局进度终点 ∈(0,1] */
  readonly end: number;
}

/**
 * 将虚拟滚动进度映射到叙事段时间轴（Camera / Scene / 粒子共用）。
 */
export class ScrollTimeline {
  /** 数学空间五幕结构 —— 非 DOM section，纯进度切片。 */
  readonly segments: ScrollSegment[] = [
    { sceneId: SCENE_IDS.hero, start: 0, end: 1 / 7 },
    { sceneId: SCENE_IDS.curvature, start: 1 / 7, end: 2 / 7 },
    { sceneId: SCENE_IDS.experiment, start: 2 / 7, end: 3 / 7 },
    { sceneId: SCENE_IDS.frenet, start: 3 / 7, end: 4 / 7 },
    { sceneId: SCENE_IDS.graph, start: 4 / 7, end: 5 / 7 },
    { sceneId: SCENE_IDS.learning, start: 5 / 7, end: 6 / 7 },
    { sceneId: SCENE_IDS.challenge, start: 6 / 7, end: 1 },
  ];

  /** @returns 活动段索引与局部进度 [0,1] */
  resolve(progress: number): { index: number; local: number; sceneId: string } {
    const u = Math.min(1, Math.max(0, progress));
    for (let i = 0; i < this.segments.length; i++) {
      const s = this.segments[i]!;
      if (u >= s.start && u <= s.end + 1e-9) {
        const span = Math.max(1e-9, s.end - s.start);
        const local = Math.min(1, Math.max(0, (u - s.start) / span));
        return { index: i, local, sceneId: s.sceneId };
      }
    }
    const last = this.segments[this.segments.length - 1]!;
    return { index: this.segments.length - 1, local: 1, sceneId: last.sceneId };
  }

  progressForScene(sceneId: string): number {
    const s = this.segments.find((x) => x.sceneId === sceneId);
    return s ? (s.start + s.end) * 0.5 : 0;
  }

  /** 用于快捷键 / 深链接：落到该幕起始附近的全球进度。 */
  entryProgress(sceneId: string): number {
    const s = this.segments.find((x) => x.sceneId === sceneId);
    return s ? Math.min(0.999, s.start + 0.005) : 0;
  }
}
