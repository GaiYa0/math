/** DOM id（与 `host-shell.css` / HTML 骨架对齐）。 */
export const HOST_IDS = {
  root: 'cs-root',
  /** 相机 / 视差挂载层（GPU-friendly transform）。 */
  spaceStage: 'cs-space-stage',
  canvasStack: 'cs-canvas-stack',
  sceneRoot: 'cs-scene-root',
  uiRoot: 'cs-ui-root',
  overlayRoot: 'cs-overlay-root',
  navChrome: 'cs-nav-chrome',
} as const;

/** SceneManager 注册键（稳定字符串契约）。 */
export const SCENE_IDS = {
  hero: 'hero',
  curvature: 'curvature',
  experiment: 'experiment',
  frenet: 'frenet',
  graph: 'graph',
  learning: 'learning',
  challenge: 'challenge',
} as const;

/** 读取 `<meta name="cs-wasm-entry" content="..."/>`，默认 Trunk 同源 glue。 */
export function readWasmGlueUrl(): string {
  const el = document.querySelector('meta[name="cs-wasm-entry"]');
  const raw = el?.getAttribute('content');
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim();
  }
  return './curvature_space.js';
}
