import type { FixResult } from './types.js';

/**
 * 依赖类问题的修复建议（CI/巡检输出 actionable hints）。
 */
export class DependencyFixer {
  static suggestMissingWasmArtifacts(pkgWasmExists: boolean): FixResult {
    const hints: string[] = [];
    const applied: string[] = [];
    if (!pkgWasmExists) {
      hints.push('运行 `npm run wasm` 生成 frontend/pkg-wasm');
      hints.push('或将 WasmLoader 配置指向可用的 glue+wasm 路径');
    }
    return { applied, hints };
  }

  static suggestKebabImport(aliasBroken: boolean): FixResult {
    if (!aliasBroken) return { applied: [], hints: [] };
    return {
      applied: [],
      hints: ['核对 tsconfig paths 与 vite.resolve.alias 一致', '优先使用相对路径或统一 @core 前缀'],
    };
  }
}
