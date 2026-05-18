import { describe, expect, it } from 'vitest';
import { FPSMonitor } from '../../frontend/performance/FPSMonitor.js';

describe('FPS 监控', () => {
  it('60Hz 帧预算下 EMA 收敛且 withinBudgetRatio', () => {
    const m = new FPSMonitor(16.67, 26);
    for (let i = 0; i < 40; i++) m.record(16.2, 60);
    const s = m.snapshot();
    expect(s.fpsEma).toBeGreaterThan(55);
    expect(s.frameMsEma).toBeLessThan(20);
    expect(s.withinBudgetRatio).toBeGreaterThan(0.95);
  });

  it('尖峰计数', () => {
    const m = new FPSMonitor(16.67, 26);
    m.record(40, 25);
    expect(m.snapshot().spikes).toBeGreaterThanOrEqual(1);
  });
});
