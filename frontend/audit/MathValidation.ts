import {
  cubicBezierDerivatives,
  dot,
  frenetFrameFromDerivatives,
  planeCurveCurvaturePrimes,
  planeCurveSignedCurvaturePrimes,
  signedCurvatureExplicitYOfX,
  unitCircleCurvatureAt,
} from '../math/formulas.js';
import type { AuditFinding, AuditReport } from './types.js';
import { finding } from './types.js';

/** 曲率公式 / Frenet / 数值稳定性（与 Rust 数学核一致）。 */
export class MathValidation {
  static readonly auditName = 'MathValidation';

  static near(a: number, b: number, eps = 1e-9): boolean {
    return Math.abs(a - b) <= eps;
  }

  static validateAll(): AuditReport {
    const findings: AuditFinding[] = [];

    try {
      const k0 = unitCircleCurvatureAt(0.3);
      if (!MathValidation.near(k0, 1, 1e-6)) {
        findings.push(finding('math-circle', 'error', 'curvature', `单位圆 κ 期望 1，得 ${k0}`));
      }
    } catch (e) {
      findings.push(
        finding('math-circle-exc', 'error', 'curvature', `单位圆校验异常：${String(e)}`),
      );
    }

    try {
      const kLine = planeCurveCurvaturePrimes(1, 0, 0, 0);
      if (!MathValidation.near(kLine, 0, 1e-12)) {
        findings.push(finding('math-line', 'error', 'curvature', `直线 κ 应为 0，得 ${kLine}`));
      }
    } catch (e) {
      findings.push(finding('math-line-exc', 'error', 'curvature', `直线校验异常：${String(e)}`));
    }

    try {
      const kPar = signedCurvatureExplicitYOfX(0, 2);
      if (!MathValidation.near(kPar, 2, 1e-12)) {
        findings.push(
          finding('math-parabola', 'error', 'explicit-y', `y=x² 在原点 κ 应为 2，得 ${kPar}`),
        );
      }
    } catch (e) {
      findings.push(finding('math-parabola-exc', 'error', 'explicit-y', String(e)));
    }

    try {
      const xp = 1;
      const yp = 2;
      const xpp = -0.5;
      const ypp = 1.25;
      const signed = planeCurveSignedCurvaturePrimes(xp, yp, xpp, ypp);
      const mag = planeCurveCurvaturePrimes(xp, yp, xpp, ypp);
      if (!MathValidation.near(Math.abs(signed), mag, 1e-12)) {
        findings.push(finding('math-signed-abs', 'error', 'parametric', '|κ_signed| ≠ κ_unsigned'));
      }
    } catch (e) {
      findings.push(finding('math-signed-abs-exc', 'error', 'parametric', String(e)));
    }

    try {
      const { d1, d2 } = cubicBezierDerivatives(0.42, [
        { x: 20, y: 120 },
        { x: 180, y: 40 },
        { x: 260, y: 220 },
        { x: 420, y: 80 },
      ]);
      const κ = planeCurveCurvaturePrimes(d1.x, d1.y, d2.x, d2.y);
      if (!Number.isFinite(κ) || κ < 0) {
        findings.push(finding('math-bezier-k', 'error', 'bezier', `Bézier κ 非法：${κ}`));
      }
    } catch (e) {
      findings.push(finding('math-bezier-exc', 'error', 'bezier', String(e)));
    }

    try {
      const rp = { x: 1, y: 0.5 };
      const rpp = { x: -0.25, y: 0.75 };
      const frame = frenetFrameFromDerivatives(rp, rpp);
      const ortho = dot(frame.tangent, frame.normal);
      if (!MathValidation.near(ortho, 0, 1e-9)) {
        findings.push(finding('math-frenet-ortho', 'error', 'frenet', `⟨T,N⟩=${ortho}`));
      }
      const tNorm = Math.hypot(frame.tangent.x, frame.tangent.y);
      const nNorm = Math.hypot(frame.normal.x, frame.normal.y);
      if (!MathValidation.near(tNorm, 1, 1e-9) || !MathValidation.near(nNorm, 1, 1e-9)) {
        findings.push(finding('math-frenet-unit', 'error', 'frenet', 'T 或 N 非单位向量'));
      }
      if (!MathValidation.near(frame.signedCurvature, planeCurveSignedCurvaturePrimes(rp.x, rp.y, rpp.x, rpp.y))) {
        findings.push(finding('math-frenet-kappa', 'error', 'frenet', '标架曲率与公式不一致'));
      }
    } catch (e) {
      findings.push(finding('math-frenet-exc', 'error', 'frenet', String(e)));
    }

    try {
      const κTiny = planeCurveCurvaturePrimes(1e-8, 1e-8, 0, 0);
      if (!Number.isFinite(κTiny)) {
        findings.push(finding('math-stability', 'error', 'numeric', '近退化速度下曲率非有限'));
      }
    } catch {
      findings.push(finding('math-stability-exc', 'warn', 'numeric', '近退化样本抛错（可接受若返回 0）'));
    }

    const errors = findings.some((f) => f.severity === 'error' || f.severity === 'critical');
    return { name: MathValidation.auditName, findings, passed: !errors };
  }
}
