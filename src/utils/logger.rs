//! 轻量日志：WASM 使用 `console`，原生使用 `stderr`；性能 / 渲染统计可节流。
#![warn(missing_docs)]

use core::sync::atomic::{AtomicBool, AtomicU64, Ordering};

#[cfg(target_arch = "wasm32")]
use wasm_bindgen::JsValue;

static LOGGING_READY: AtomicBool = AtomicBool::new(false);

/// 进程 / WASM 实例级一次性初始化（幂等）。
pub fn init_runtime_logging() {
    if LOGGING_READY.swap(true, Ordering::SeqCst) {
        return;
    }
    debug("curvature-space logger ready");
}

/// 调试日志（高频路径请自行节流）。
pub fn debug(msg: &str) {
    #[cfg(target_arch = "wasm32")]
    {
        web_sys::console::log_1(&JsValue::from_str(msg));
    }
    #[cfg(not(target_arch = "wasm32"))]
    {
        eprintln!("[curvature-space] {msg}");
    }
}

/// WASM 宿主可见错误（`console.error`）。
pub fn wasm_error(msg: &str) {
    #[cfg(target_arch = "wasm32")]
    {
        web_sys::console::error_1(&JsValue::from_str(msg));
    }
    #[cfg(not(target_arch = "wasm32"))]
    {
        eprintln!("[curvature-space][error] {msg}");
    }
}

/// 与 `debug` 等价别名（语义强调跨边界噪声）。
pub fn wasm_log(msg: &str) {
    debug(msg);
}

static LAST_PERF_MS: AtomicU64 = AtomicU64::new(0);

/// 性能采样日志：`label` + 毫秒耗时；按 `constants::PERF_LOG_MIN_INTERVAL_MS` 节流。
pub fn perf_log(label: &'static str, elapsed_ms: f64) {
    use crate::utils::constants;
    if !elapsed_ms.is_finite() || elapsed_ms < 0.0 {
        wasm_error(&format!("perf_log non-finite label={label}"));
        return;
    }
    let now_ms = now_ms_coarse();
    let now_u = now_ms as u64;
    let last = LAST_PERF_MS.load(Ordering::Relaxed);
    let gap_ok =
        last == 0 || now_u.saturating_sub(last) >= constants::PERF_LOG_MIN_INTERVAL_MS as u64;
    if !gap_ok {
        return;
    }
    LAST_PERF_MS.store(now_u, Ordering::Relaxed);
    debug(&format!("[perf] {label}: {elapsed_ms:.3} ms"));
}

fn now_ms_coarse() -> f64 {
    #[cfg(target_arch = "wasm32")]
    {
        js_sys::Date::now()
    }
    #[cfg(not(target_arch = "wasm32"))]
    {
        use std::time::{SystemTime, UNIX_EPOCH};
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs_f64() * 1000.0)
            .unwrap_or(0.0)
    }
}

/// 渲染帧摘要（顶点数 / 曲线 revision），供宿主 overlay。
pub fn render_stats(vertices: usize, curve_revision: u64, dirty_cache: bool) {
    debug(&format!(
        "[render] verts={vertices} curve_rev={curve_revision} cache_dirty_hint={dirty_cache}"
    ));
}
