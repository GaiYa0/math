import type { AuditFinding, AuditReport, RenderAuditInput } from './types.js';
import { finding } from './types.js';

/** draw / clear / overdraw / layer invalidation / blur。 */
export class RenderAudit {
  static readonly auditName = 'RenderAudit';

  static run(input: RenderAuditInput = {}): AuditReport {
    const findings: AuditFinding[] = [];
    const {
      drawCallsEstimate,
      canvasClears,
      batchesSubmitted,
      layerInvalidateRects,
      backdropBlurPx,
      clearStrategy,
    } = input;

    if (drawCallsEstimate !== undefined && drawCallsEstimate > 220) {
      findings.push(
        finding(
          'render-drawcalls',
          'warn',
          'draw-calls',
          `估算 draw calls ${drawCallsEstimate}`,
          '合并路径描边；减少每层独立 shadowBlur。',
        ),
      );
    }

    if (canvasClears !== undefined && canvasClears > 12) {
      findings.push(
        finding(
          'render-clear',
          'warn',
          'canvas-clear',
          `清屏次数 ${canvasClears}`,
          '多层 Canvas 默认 full clear；谨慎开启 experimentalLocalClear。',
        ),
      );
    }

    if (
      batchesSubmitted !== undefined &&
      drawCallsEstimate !== undefined &&
      batchesSubmitted > 0 &&
      drawCallsEstimate / batchesSubmitted > 40
    ) {
      findings.push(
        finding(
          'render-overdraw',
          'info',
          'overdraw',
          '批次与 draw 估算比值偏高，可能存在 overdrawing',
          '裁剪可视区域；热力半透明叠加适度。',
        ),
      );
    }

    if (layerInvalidateRects !== undefined && layerInvalidateRects > 48) {
      findings.push(
        finding(
          'render-invalidate',
          'warn',
          'layer-invalidation',
          `单层 invalidateRect 调用 ${layerInvalidateRects}`,
          '合并脏矩形；过小矩形过多会增加状态切换。',
        ),
      );
    }

    if (backdropBlurPx !== undefined && backdropBlurPx > 18) {
      findings.push(
        finding(
          'render-blur',
          'warn',
          'blur-cost',
          `backdrop-filter ${backdropBlurPx}px+ 开销大`,
          'compact 模式降低 --cs-blur-md。',
        ),
      );
    }

    if (clearStrategy === 'dirtyOnly') {
      findings.push(
        finding(
          'render-dirty-strategy',
          'info',
          'clear-strategy',
          '当前使用 dirtyOnly 清屏',
          '多层 Canvas 易出现残影；验收所有 Scene 视觉。',
        ),
      );
    }

    const errors = findings.some((f) => f.severity === 'error' || f.severity === 'critical');
    return { name: RenderAudit.auditName, findings, passed: !errors };
  }
}
