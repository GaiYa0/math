//! 引擎级常量：ABI、采样上限、数值护栏（禁止散落魔法数）。
#![warn(missing_docs)]

/// 与 `wasm::exports::engine_abi_version` 对齐。
pub const ENGINE_ABI_VERSION: u32 = 3;

/// 曲线离散样本默认上限（防止宿主误传特大 count）。
pub const MAX_CURVE_SAMPLES: usize = 4096;

/// 数值微分默认步长（参数域 $[0,1]$ 内）。
pub const DEFAULT_NUMERIC_H: f64 = 1e-5;

/// `performance.now()` 日志节流：同一标签最小间隔（毫秒）。
pub const PERF_LOG_MIN_INTERVAL_MS: f64 = 250.0;
