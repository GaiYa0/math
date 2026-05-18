import { describe, expect, it } from 'vitest';
import { SceneIntegrator } from '../../frontend/integration/SceneIntegrator.js';

describe('Scene 生命周期契约', () => {
  it('包含 SceneManager 顺序关键字', () => {
    const order = SceneIntegrator.expectedTransitionEvents().join(' ');
    expect(order).toContain('onEnter');
    expect(order).toContain('onExit');
    expect(order).toContain('destroy');
  });

  it('注册场景 ID 完整', () => {
    expect(SceneIntegrator.requiredSceneIds()).toHaveLength(7);
  });
});
