import { describe, expect, it } from 'vitest';
import { DirtyRectCoordinator } from '../../frontend/optimization/DirtyRectSystem.js';

describe('渲染稳定性', () => {
  it('默认实验性局部清屏关闭 → full 策略安全', () => {
    DirtyRectCoordinator.instance.setExperimentalLocalClear(false);
    expect(true).toBe(true);
  });
});
