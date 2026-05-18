//! Rust ↔ JS **类型契约**：枚举与小结构体；大块数据仍走 `exports` 中的 TypedArray 切片。
#![warn(missing_docs)]

use wasm_bindgen::prelude::*;

/// 宿主识别的曲线族（与 FFI 文档同步；内核当前主路径为三次 Bézier）。
#[wasm_bindgen]
#[repr(u32)]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum CurveKind {
    /// 四点三次 Bézier。
    CubicBezier = 0,
    /// 三点二次 Bézier。
    QuadraticBezier = 1,
    /// 表格 / 内联函数驱动的参数曲线。
    ParametricInline = 2,
}
