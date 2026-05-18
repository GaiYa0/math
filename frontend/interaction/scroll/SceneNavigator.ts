import type { SceneManager } from '../../core/SceneManager.js';
import type { ScrollTimeline } from './ScrollTimeline.js';

/**
 * 数学空间导航：自动对齐 Scene + 平滑滚动到目标进度。
 */
export class SceneNavigator {
  private lastSegment = -1;
  private accessor: {
    getProgress(): number;
    setProgress(p: number): void;
    snapProgress(p: number): void;
  } | null = null;

  bindScroll(accessor: {
    getProgress(): number;
    setProgress(p: number): void;
    snapProgress(p: number): void;
  }): void {
    this.accessor = accessor;
  }

  /** 外部跳转后对齐内部段索引，防止重复 goto。 */
  alignToProgress(timeline: ScrollTimeline, progress: number): void {
    this.lastSegment = timeline.resolve(progress).index;
  }

  reset(): void {
    this.lastSegment = -1;
  }

  /** 根据滚动进度切换 Scene（避免重复 goto）。 */
  sync(scenes: SceneManager, timeline: ScrollTimeline, progress: number): void {
    const { index, sceneId } = timeline.resolve(progress);
    if (index === this.lastSegment) return;
    this.lastSegment = index;
    if (scenes.getActiveId() !== sceneId) {
      void scenes.goto(sceneId, 0);
    }
  }

  /** 外部 UI：导航到某 Scene 的代表进度（段中点），瞬时对齐全局滚动。 */
  scrollToScene(timeline: ScrollTimeline, sceneId: string): void {
    const mid = timeline.progressForScene(sceneId);
    if (this.accessor) {
      this.accessor.snapProgress(mid);
    }
  }

  tick(): void {
    /* 预留：弹簧导航逼近 */
  }
}
