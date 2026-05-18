import type { AuditFinding, AuditReport, WasmAuditInput } from './types.js';
import { finding } from './types.js';

/** JS/WASM 桥、序列化体积、无谓克隆、tick 峰值。 */
export class WasmAudit {
  static readonly auditName = 'WasmAudit';

  static run(input: WasmAuditInput = {}): AuditReport {
    const findings: AuditFinding[] = [];
    const { bridgeCallsPerFrame, bytesTransferredEma, unnecessaryCloneHint, abiOk, tickSpikeMs } =
      input;

    if (abiOk === false) {
      findings.push(
        finding(
          'wasm-abi',
          'critical',
          'abi',
          'WASM ABI 与宿主不一致',
          '重新 wasm-pack 并核对 ENGINE_ABI_VERSION_EXPECTED。',
        ),
      );
    }

    if (bridgeCallsPerFrame !== undefined && bridgeCallsPerFrame > 14) {
      findings.push(
        finding(
          'wasm-bridge-freq',
          'warn',
          'bridge',
          `每帧桥接调用 ${bridgeCallsPerFrame} 次`,
          '合并 pullFullCurveBuffers；缓存 revision。',
        ),
      );
    }

    if (bytesTransferredEma !== undefined && bytesTransferredEma > 512 * 1024) {
      findings.push(
        finding(
          'wasm-transfer',
          'warn',
          'serialization',
          `估算每帧搬运 ${(bytesTransferredEma / 1024).toFixed(0)} KiB`,
          '减少样本数；避免 slice 拷贝大块缓冲。',
        ),
      );
    }

    if (unnecessaryCloneHint) {
      findings.push(
        finding(
          'wasm-clone',
          'warn',
          'clone',
          '检测到可疑的缓冲克隆路径',
          'WasmBridge 使用 scratch + subarray。',
        ),
      );
    }

    if (tickSpikeMs !== undefined && tickSpikeMs > 12) {
      findings.push(
        finding(
          'wasm-spike',
          'warn',
          'compute-spike',
          `WASM tick 尖峰 ${tickSpikeMs.toFixed(1)}ms`,
          '内核热点 profiling；降低曲线分辨率。',
        ),
      );
    }

    const critical = findings.some((f) => f.severity === 'critical');
    const errors = findings.some((f) => f.severity === 'error');
    return { name: WasmAudit.auditName, findings, passed: !critical && !errors };
  }
}
