import type { EventBus } from './EventBus.js';
import type { BaseScene, SceneHostContext } from '../scene/BaseScene.js';
import type { StateManager } from './StateManager.js';

export type SceneFactory = () => BaseScene;

/**
 * Scene 注册 / 切换 / 预加载 / 过渡（时间盒）。
 */
export class SceneManager {
  private readonly factories = new Map<string, SceneFactory>();
  private readonly preloaded = new Set<string>();
  private active: BaseScene | null = null;
  private activeId: string | null = null;

  constructor(private readonly host: SceneHostContext) {}

  register(id: string, factory: SceneFactory): void {
    this.factories.set(id, factory);
  }

  private instantiate(id: string): BaseScene {
    const f = this.factories.get(id);
    if (!f) throw new Error(`SceneManager: unknown scene '${id}'`);
    return f();
  }

  async preload(id: string): Promise<void> {
    if (this.preloaded.has(id)) return;
    const probe = this.instantiate(id);
    await Promise.resolve(probe.preload());
    await Promise.resolve(probe.destroy());
    this.preloaded.add(id);
  }

  /**
   * @param transitionMs 简易淡出窗口（占位；后续接 GPU transition）。
   */
  async goto(id: string, transitionMs = 0): Promise<void> {
    this.host.state.patch((s) => {
      s.sceneMeta.pendingId = id;
    });

    const from = this.activeId;

    if (transitionMs > 0) {
      await new Promise<void>((r) => setTimeout(r, transitionMs));
    }

    await this.preload(id);

    if (this.active) {
      await Promise.resolve(this.active.onExit());
      await Promise.resolve(this.active.destroy());
      this.active = null;
      this.activeId = null;
    }

    const next = this.instantiate(id);
    await Promise.resolve(next.init());
    await Promise.resolve(next.onEnter());

    this.active = next;
    this.activeId = id;

    this.host.state.patch((s) => {
      s.currentSceneId = id;
      s.sceneMeta.pendingId = null;
    });

    this.host.events.emit('scene:transition', { from, to: id });
  }

  update(dt: number): void {
    this.active?.update(dt);
  }

  render(alpha: number): void {
    this.active?.render(alpha);
  }

  getActiveId(): string | null {
    return this.activeId;
  }

  async destroyActive(): Promise<void> {
    if (!this.active) return;
    await Promise.resolve(this.active.onExit());
    await Promise.resolve(this.active.destroy());
    this.active = null;
    this.activeId = null;
  }
}
