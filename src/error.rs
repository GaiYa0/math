//! 全局错误类型聚合（供 Engine / Math / WASM 边界统一映射）。
#![warn(missing_docs)]

pub use crate::core::error::EngineError;
pub use crate::math::error::MathError;
