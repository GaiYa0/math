//! Engine 域错误：调度 / 状态迁移 / I/O 契约违背。
#![warn(missing_docs)]

use thiserror::Error;

use crate::math::error::MathError;

/// Engine 不可恢复或需上层处理的失败。
#[derive(Debug, Error)]
pub enum EngineError {
    /// 数学内核返回的错误。
    #[error("math: {0}")]
    Math(#[from] MathError),

    /// 调度器配置非法。
    #[error("scheduler misconfigured: {0}")]
    Scheduler(String),

    /// 生命周期非法迁移。
    #[error("lifecycle: {0}")]
    Lifecycle(String),

    /// 缓存或缓冲区容量不足。
    #[error("buffer: {0}")]
    Buffer(String),
}
