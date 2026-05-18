//! 曲率引擎 — **入口协调层**：panic hook、日志初始化、WASM 装载钩子。
//! 业务逻辑分布在 `core` / `math` / `wasm`，禁止在本文件堆砌算法。
#![warn(missing_docs)]

pub mod animation;
pub mod core;
pub mod error;
pub mod interaction;
pub mod math;
pub mod render;
pub mod utils;
pub mod wasm;

#[cfg(target_arch = "wasm32")]
use wasm_bindgen::prelude::*;

/// WASM 装载后立即初始化宿主诊断能力。
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen(start)]
pub fn wasm_start() {
    console_error_panic_hook::set_once();
    utils::logger::init_runtime_logging();
    if let Err(e) = wasm::bridge::ensure_engine_started() {
        utils::logger::wasm_error(&format!("engine bootstrap failed: {e}"));
    }
}

/// 原生侧单元测试 / CLI：等价初始化（无 console）。
#[cfg(not(target_arch = "wasm32"))]
pub fn native_engine_init() {
    utils::logger::init_runtime_logging();
}
