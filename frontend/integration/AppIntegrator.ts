import type { Application } from '../core/Application.js';

/** 宿主启动编排与健康钩子（课程交付验收）。 */
export class AppIntegrator {
  static readonly bootstrapSteps = [
    'EventBus + StateManager',
    'RenderEngine.mountLayers',
    'SpaceInteractionModule',
    'WasmBridge.init（可选）',
    'UIManager.mount',
    'LearningKit',
    'SceneManager.register × 7',
    'PerformanceManager.attach',
    'Engine.init → scenes.goto(hero) → start',
  ] as const;

  static describePipeline(): readonly string[] {
    return AppIntegrator.bootstrapSteps;
  }

  /** 注册全局错误兜底（避免静默失败）。 */
  static attachGlobalErrorHandlers(): void {
    if (typeof window === 'undefined') return;
    window.addEventListener('error', (ev) => {
      console.error('[AppIntegrator]', ev.error ?? ev.message);
    });
    window.addEventListener('unhandledrejection', (ev) => {
      console.error('[AppIntegrator] unhandledrejection', ev.reason);
    });
  }

  /** 与 Application.shutdown 配对调用（扩展位）。 */
  static async finalizeShutdown(app: Application): Promise<void> {
    await app.shutdown();
  }
}
