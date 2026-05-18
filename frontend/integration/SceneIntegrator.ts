/**
 * Scene 生命周期契约（与 SceneManager.goto 顺序对齐）。
 */
export const SCENE_LIFECYCLE_ORDER = [
  'preload',
  'destroy(preload probe)',
  'goto: onExit→destroy(previous)',
  'init',
  'onEnter',
  'update/render (per frame)',
  'onExit',
  'destroy',
] as const;

export class SceneIntegrator {
  static expectedTransitionEvents(): string[] {
    return [...SCENE_LIFECYCLE_ORDER];
  }

  /** 校验命名场景集合完整（松耦合字符串契约）。 */
  static requiredSceneIds(): string[] {
    return ['hero', 'curvature', 'experiment', 'frenet', 'graph', 'learning', 'challenge'];
  }
}
