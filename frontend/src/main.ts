import { CoreEngine } from '@/core/CoreEngine';
import { loadWasmMath } from '@/adapters/wasmBridge';
import { hydrateFromStorage, wirePersistence } from '@/adapters/persistence';
import { RenderEngine } from '@/engines/render/RenderEngine';
import { InteractionEngine } from '@/engines/interaction/InteractionEngine';
import { AnimationEngine } from '@/engines/animation/AnimationEngine';
import { KnowledgeGraphEngine } from '@/engines/knowledge/KnowledgeGraphEngine';
import { UISystem } from '@/ui/UISystem';
import { registerSceneHooks } from '@/scenes/registerScenes';

async function registerServiceWorker(): Promise<void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
  } catch {
    /* offline dev / file:// */
  }
}

function main(): void {
  const canvasBg = document.getElementById('canvas-bg');
  const canvasMath = document.getElementById('canvas-math');
  const canvasIx = document.getElementById('canvas-interaction');
  const scrollRoot = document.getElementById('scroll-root');
  if (
    !(canvasBg instanceof HTMLCanvasElement) ||
    !(canvasMath instanceof HTMLCanvasElement) ||
    !(canvasIx instanceof HTMLCanvasElement) ||
    !(scrollRoot instanceof HTMLElement)
  ) {
    throw new Error('CurvatureSpace: required DOM canvas / scroll root missing');
  }

  const core = new CoreEngine(loadWasmMath);
  const render = new RenderEngine(canvasBg, canvasMath, canvasIx);

  core.register(render);
  core.register(new InteractionEngine(canvasIx, () => render.getProjection()));
  core.register(new AnimationEngine(scrollRoot));
  core.register(new KnowledgeGraphEngine());
  core.register(new UISystem());

  registerSceneHooks(core);
  hydrateFromStorage(core);
  wirePersistence(core);

  void (async () => {
    await registerServiceWorker();
    await core.bootstrap();
    core.start();
  })();
}

main();
