/**
 * SceneManager 侧的过渡元数据（非几何 SceneGraph）。
 */
export interface SceneMetaSnapshot {
  /** `goto` 尚未完成解析时为非 null。 */
  pendingId: string | null;
  /** 最近一次切换耗时上限参考（毫秒）。 */
  transitionBudgetMs: number;
}

export function createSceneMetaSnapshot(): SceneMetaSnapshot {
  return {
    pendingId: null,
    transitionBudgetMs: 420,
  };
}
