import type { ValidationCheck, ValidationReport } from './ValidationTypes.js';

export interface DesktopMetrics {
  fpsEma?: number;
  frameMsEma?: number;
  widthCss?: number;
}

/** 桌面端 ≥1080p 附近 FPS ≥58、帧时预算内。 */
export class DesktopValidation {
  static run(m: DesktopMetrics = {}): ValidationReport {
    const checks: ValidationCheck[] = [];
    const fpsOk = m.fpsEma === undefined || m.fpsEma >= 58;
    checks.push({
      id: 'desktop-fps',
      ok: fpsOk,
      detail:
        m.fpsEma !== undefined ? `FPS EMA ${m.fpsEma.toFixed(1)}（目标 ≥58）` : '未采样（静态巡检跳过）',
    });
    const msOk = m.frameMsEma === undefined || m.frameMsEma <= 19;
    checks.push({
      id: 'desktop-frame-ms',
      ok: msOk,
      detail:
        m.frameMsEma !== undefined
          ? `帧时 EMA ${m.frameMsEma.toFixed(2)}ms（目标 ≤19）`
          : '未采样（静态巡检跳过）',
    });
    const resOk = m.widthCss === undefined || m.widthCss >= 960;
    checks.push({
      id: 'desktop-width',
      ok: resOk,
      detail: m.widthCss !== undefined ? `CSS 宽度 ${m.widthCss}px` : '未采样',
    });
    return {
      name: 'DesktopValidation',
      checks,
      passed: checks.every((c) => c.ok),
    };
  }
}
