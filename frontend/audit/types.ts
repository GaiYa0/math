export type AuditSeverity = 'info' | 'warn' | 'error' | 'critical';

export interface AuditFinding {
  id: string;
  severity: AuditSeverity;
  category: string;
  message: string;
  hint?: string;
}

export interface AuditReport {
  name: string;
  findings: AuditFinding[];
  passed: boolean;
}

export interface PerformanceAuditInput {
  fpsEma?: number;
  frameMsEma?: number;
  spikes?: number;
  droppedFrames?: number;
  framesTotal?: number;
  wasmTickMsEma?: number;
  particleActiveCap?: number;
}

export interface MemoryAuditInput {
  listenerCountEstimate?: number;
  detachedCanvasCount?: number;
  pooledObjectsLeakedHint?: boolean;
  typedArrayAllocPerFrameHint?: number;
  wasmBridgeCloneWarnings?: number;
}

export interface RenderAuditInput {
  drawCallsEstimate?: number;
  canvasClears?: number;
  batchesSubmitted?: number;
  layerInvalidateRects?: number;
  backdropBlurPx?: number;
  clearStrategy?: string;
}

export interface WasmAuditInput {
  bridgeCallsPerFrame?: number;
  bytesTransferredEma?: number;
  unnecessaryCloneHint?: boolean;
  abiOk?: boolean;
  tickSpikeMs?: number;
}

export interface UIConsistencyInput {
  cssVariablesPresent?: string[];
  densityModes?: string[];
  overlayClassPrefixes?: string[];
}

export function mergeReports(name: string, reports: AuditReport[]): AuditReport {
  const findings = reports.flatMap((r) => r.findings);
  const passed = reports.every((r) => r.passed);
  return { name, findings, passed };
}

export function finding(
  id: string,
  severity: AuditSeverity,
  category: string,
  message: string,
  hint?: string,
): AuditFinding {
  return { id, severity, category, message, hint };
}
