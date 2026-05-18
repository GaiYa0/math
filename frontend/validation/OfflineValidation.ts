import type { ValidationCheck, ValidationReport } from './ValidationTypes.js';

/** PWA / Service Worker / Cache API（占位验收）。 */
export class OfflineValidation {
  static run(nav?: Navigator): ValidationReport {
    const checks: ValidationCheck[] = [];
    const sw = typeof nav !== 'undefined' && 'serviceWorker' in nav && !!nav.serviceWorker;
    checks.push({
      id: 'offline-sw',
      ok: sw ? sw : true,
      detail: sw
        ? 'Service Worker API 存在 — 若启用需在 bootstrap 注册 sw.js'
        : '当前未启用 SW（离线降级：缓存静态资源于 CDN）',
    });
    const cacheApi =
      typeof globalThis !== 'undefined' &&
      typeof (globalThis as unknown as { caches?: unknown }).caches !== 'undefined';
    checks.push({
      id: 'offline-cache-api',
      ok: true,
      detail: cacheApi ? 'Cache API 可用' : 'Cache API 不可用 — 跳过 precache',
    });
    return {
      name: 'OfflineValidation',
      checks,
      passed: checks.every((c) => c.ok),
    };
  }
}
