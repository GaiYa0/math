import type { AuditFinding, AuditReport, MemoryAuditInput } from './types.js';
import { finding } from './types.js';

/** 泄漏类风险：Canvas、监听、池、TypedArray、桥接克隆。 */
export class MemoryAudit {
  static readonly auditName = 'MemoryAudit';

  static run(input: MemoryAuditInput = {}): AuditReport {
    const findings: AuditFinding[] = [];
    const {
      listenerCountEstimate,
      detachedCanvasCount,
      pooledObjectsLeakedHint,
      typedArrayAllocPerFrameHint,
      wasmBridgeCloneWarnings,
    } = input;

    if (listenerCountEstimate !== undefined && listenerCountEstimate > 80) {
      findings.push(
        finding(
          'mem-listeners',
          'warn',
          'event-listener',
          `估算全局监听 ${listenerCountEstimate}，可能存在泄漏`,
          '在 Scene.onExit / dispose 中注销；使用 EventBus.off 模式。',
        ),
      );
    }

    if (detachedCanvasCount !== undefined && detachedCanvasCount > 0) {
      findings.push(
        finding(
          'mem-canvas',
          'error',
          'canvas',
          `检测到 ${detachedCanvasCount} 个疑似游离 Canvas`,
          'RenderEngine.dispose 应卸载 mount 节点。',
        ),
      );
    }

    if (pooledObjectsLeakedHint) {
      findings.push(
        finding(
          'mem-pool',
          'warn',
          'object-pool',
          '对象池归还路径不完整',
          '检查 ObjectPool.release / finally 分支。',
        ),
      );
    }

    if (typedArrayAllocPerFrameHint !== undefined && typedArrayAllocPerFrameHint > 4) {
      findings.push(
        finding(
          'mem-typed-array',
          'warn',
          'typed-array',
          `每帧 TypedArray 分配约 ${typedArrayAllocPerFrameHint}`,
          '复用 scratch 缓冲；使用 SharedBufferManager。',
        ),
      );
    }

    if (wasmBridgeCloneWarnings !== undefined && wasmBridgeCloneWarnings > 0) {
      findings.push(
        finding(
          'mem-wasm-clone',
          'warn',
          'wasm-bridge',
          `WASM 桥接不必要的 slice/clone 告警 ${wasmBridgeCloneWarnings}`,
          '优先 subarray + 视图写入 WASM memory。',
        ),
      );
    }

    const critical = findings.some((f) => f.severity === 'critical');
    const errors = findings.some((f) => f.severity === 'error');
    return { name: MemoryAudit.auditName, findings, passed: !critical && !errors };
  }
}
