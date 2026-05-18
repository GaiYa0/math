import { mergeReports } from '../audit/types.js';
import { ArchitectureAudit } from '../audit/ArchitectureAudit.js';
import { MathValidation } from '../audit/MathValidation.js';
import { MemoryAudit } from '../audit/MemoryAudit.js';
import { PerformanceAudit } from '../audit/PerformanceAudit.js';
import { RenderAudit } from '../audit/RenderAudit.js';
import { UIConsistencyAudit } from '../audit/UIConsistencyAudit.js';
import { WasmAudit } from '../audit/WasmAudit.js';
import type { AuditReport } from '../audit/types.js';
import type {
  MemoryAuditInput,
  PerformanceAuditInput,
  RenderAuditInput,
  WasmAuditInput,
} from '../audit/types.js';

export interface AuditSuiteOptions {
  frontendTsFiles?: Record<string, string>;
  variablesCss?: string;
  performance?: PerformanceAuditInput;
  memory?: MemoryAuditInput;
  render?: RenderAuditInput;
  wasm?: WasmAuditInput;
}

/** 一键巡检聚合（CI / final-check）。 */
export function runAuditSuite(opts: AuditSuiteOptions = {}): AuditReport {
  const reports: AuditReport[] = [];

  reports.push(MathValidation.validateAll());

  if (opts.frontendTsFiles && Object.keys(opts.frontendTsFiles).length > 0) {
    reports.push(ArchitectureAudit.run(opts.frontendTsFiles));
  }

  reports.push(UIConsistencyAudit.run(opts.variablesCss));

  reports.push(PerformanceAudit.run(opts.performance));
  reports.push(MemoryAudit.run(opts.memory));
  reports.push(RenderAudit.run(opts.render));
  reports.push(WasmAudit.run(opts.wasm));

  return mergeReports('AuditSuite', reports);
}
