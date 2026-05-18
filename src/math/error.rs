//! 数学域错误（可恢复 / 可降级）。
#![warn(missing_docs)]

use thiserror::Error;

/// 数学计算失败原因。
#[derive(Debug, Error)]
pub enum MathError {
    /// 非法输入参数。
    #[error("invalid parameter: {0}")]
    InvalidParameter(String),

    /// 数值非有限（NaN / Inf）。
    #[error("non-finite value at operation `{0}`")]
    NonFinite(&'static str),

    /// 导数过小导致数值不稳定。
    #[error("degenerate derivative")]
    Degenerate,

    /// 自定义曲线未实现解析导数（调用方应使用数值微分）。
    #[error("analytic derivative unavailable")]
    NoAnalyticDerivative,
}
