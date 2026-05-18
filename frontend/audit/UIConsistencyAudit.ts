import type { AuditFinding, AuditReport, UIConsistencyInput } from './types.js';
import { finding } from './types.js';

/** Typography / Color / Motion / HUD / Overlay 契约。 */
export class UIConsistencyAudit {
  static readonly auditName = 'UIConsistencyAudit';

  static readonly requiredCssVars = [
    '--cs-font-sans',
    '--cs-font-mono',
    '--cs-bg-app',
    '--cs-text-heading',
    '--cs-accent-primary',
    '--cs-duration-mid',
    '--cs-ease-out-expo',
    '--cs-blur-md',
  ];

  static run(variablesCssText?: string, extra?: UIConsistencyInput): AuditReport {
    const findings: AuditFinding[] = [];
    const text = variablesCssText ?? '';

    for (const v of UIConsistencyAudit.requiredCssVars) {
      if (!text.includes(`${v}:`)) {
        findings.push(
          finding(
            `ui-var-${v}`,
            'warn',
            'typography-color-motion',
            `variables.css 缺少 token：${v}`,
            '保持 Phase 6 设计令牌完整。',
          ),
        );
      }
    }

    const modes = extra?.densityModes ?? ['full', 'compact'];
    if (!modes.includes('compact')) {
      findings.push(
        finding(
          'ui-density',
          'warn',
          'motion-system',
          '未声明 compact 密度降级',
          ':root[data-cs-density="compact"] 应收紧 blur/shadow。',
        ),
      );
    }

    const prefixes = extra?.overlayClassPrefixes ?? ['cs-panel-shell', 'cs-math-chip'];
    if (!prefixes.some((p) => text.includes(`.${p}`) || text.includes(p))) {
      findings.push(
        finding(
          'ui-overlay',
          'info',
          'overlay',
          '未在传入样式中校验 HUD/Overlay 类前缀（可能分包在其他 CSS）',
          '确认 ui-components.css / host-shell.css 使用统一 shell。',
        ),
      );
    }

    const errors = findings.some((f) => f.severity === 'error' || f.severity === 'critical');
    return { name: UIConsistencyAudit.auditName, findings, passed: !errors };
  }
}
