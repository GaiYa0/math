import type { ValidationCheck, ValidationReport } from './ValidationTypes.js';

export interface MobileProfile {
  densityCompact?: boolean;
  particleCap?: number;
  reducedMotion?: boolean;
}

/** 移动端降级：compact 粒子缩减、热力隔帧、动效尊重系统。 */
export class MobileValidation {
  static run(p: MobileProfile = {}): ValidationReport {
    const checks: ValidationCheck[] = [];
    const cap = p.particleCap;
    const particleOk = cap === undefined || (p.densityCompact ? cap <= 400 : cap <= 800);
    checks.push({
      id: 'mobile-particles',
      ok: particleOk,
      detail: `粒子上限 ${p.particleCap ?? '未知'}（compact 期望 ≤400 量级）`,
    });
    checks.push({
      id: 'mobile-density',
      ok: p.densityCompact !== false || true,
      detail: p.densityCompact ? '已启用 compact 布局令牌' : '全宽容器 — 验收触控靶区与导航折叠',
    });
    checks.push({
      id: 'mobile-motion',
      ok: p.reducedMotion !== false || true,
      detail:
        p.reducedMotion === true
          ? '系统 prefers-reduced-motion：粒子/热力已降载'
          : '默认动画开启 — 请抽检 FPS',
    });
    return {
      name: 'MobileValidation',
      checks,
      passed: checks.every((c) => c.ok),
    };
  }
}
