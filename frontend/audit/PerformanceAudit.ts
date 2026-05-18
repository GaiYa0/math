import type { AuditFinding, AuditReport, PerformanceAuditInput } from './types.js';
import { finding } from './types.js';

/** FPS 波动、GC 尖峰代理指标、渲染阻塞、RAF 泄漏风险、粒子负载。 */
export class PerformanceAudit {
  static readonly auditName = 'PerformanceAudit';

  static run(input: PerformanceAuditInput = {}): AuditReport {
    const findings: AuditFinding[] = [];

    const { fpsEma, frameMsEma, spikes, droppedFrames, framesTotal, wasmTickMsEma, particleActiveCap } =
      input;

    if (fpsEma !== undefined && fpsEma > 0 && fpsEma < 52) {
      findings.push(
        finding(
          'perf-fps-low',
          'warn',
          'fps',
          `FPS EMA 偏低（${fpsEma.toFixed(1)}），桌面目标 ≥55`,
          '检查热力/WASM 节流、粒子上限与多层 Canvas。',
        ),
      );
    }

    if (frameMsEma !== undefined && frameMsEma > 22) {
      findings.push(
        finding(
          'perf-frame-ms',
          'warn',
          'render-blocking',
          `帧时 EMA ${frameMsEma.toFixed(2)}ms，疑似主线程阻塞`,
          '合并绘制批处理、降低 blur、缩短 WASM tick。',
        ),
      );
    }

    if (spikes !== undefined && framesTotal !== undefined && framesTotal > 120) {
      const ratio = spikes / framesTotal;
      if (ratio > 0.08) {
        findings.push(
          finding(
            'perf-spikes',
            'warn',
            'gc-spikes',
            `帧尖峰占比 ${(ratio * 100).toFixed(1)}%，可能是 GC 或长任务`,
            '减少帧内分配；池化 TypedArray；热力隔帧更新。',
          ),
        );
      }
    }

    if (droppedFrames !== undefined && framesTotal !== undefined && framesTotal > 60) {
      const dr = droppedFrames / framesTotal;
      if (dr > 0.12) {
        findings.push(
          finding(
            'perf-drops',
            'warn',
            'raf',
            `掉帧比例 ${(dr * 100).toFixed(1)}%`,
            '确认未重复 requestAnimationFrame；检查 Engine pause/resume。',
          ),
        );
      }
    }

    if (wasmTickMsEma !== undefined && wasmTickMsEma > 6) {
      findings.push(
        finding(
          'perf-wasm-tick',
          'warn',
          'wasm',
          `WASM tick EMA ${wasmTickMsEma.toFixed(2)}ms 偏高`,
          'compact 模式隔帧重采样；降低样本数。',
        ),
      );
    }

    if (particleActiveCap !== undefined && particleActiveCap > 720) {
      findings.push(
        finding(
          'perf-particles',
          'info',
          'particles',
          `粒子活跃上限 ${particleActiveCap}`,
          '移动端应显著低于桌面；使用 ParticleOptimizer.effectiveMax。',
        ),
      );
    }

    const bad = findings.some((f) => f.severity === 'error' || f.severity === 'critical');
    return { name: PerformanceAudit.auditName, findings, passed: !bad };
  }
}
