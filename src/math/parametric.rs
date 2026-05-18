//! **参数曲线抽象**：统一 Bézier / 自定义 $x(t),y(t)$ 采样接口。
#![warn(missing_docs)]

use crate::math::error::MathError;
use crate::math::vector::Vector2;

/// 平面参数曲线：宿主可提供解析导数以提速；否则走数值分支。
pub trait ParametricCurve2 {
    /// 位置 $\mathbf{r}(t)$。
    fn sample(&self, t: f64) -> Result<Vector2, MathError>;

    /// 解析一阶导；缺省时返回 `Ok(None)`（上层可走数值差分）。
    fn derivative_analytic(&self, t: f64) -> Result<Option<Vector2>, MathError>;

    /// 解析二阶导。
    fn second_derivative_analytic(&self, t: f64) -> Result<Option<Vector2>, MathError>;

    /// $t\in[0,1]$ 语义边界提示。
    fn clamp_domain(&self, t: f64) -> f64 {
        crate::math::geometry::clamp_unit_t(t)
    }
}

/// 自定义离散表达式：**不推荐 FFI 直接传闭包**；此处适用于宿主预先填入系数向量后在 Rust 侧构造的实现（占位）。
///
/// Phase 2 提供表格驱动的内置原型曲线族占位：`LUTSpline` 可由后续扩展。
#[derive(Clone, Debug)]
pub struct InlineFnCurve {
    sample_impl:
        fn(f64) -> Result<Vector2, MathError>,
    d1_impl: fn(f64) -> Result<Option<Vector2>, MathError>,
    d2_impl: fn(f64) -> Result<Option<Vector2>, MathError>,
}

impl InlineFnCurve {
    /// 从原生 Rust 函数句柄实例化（WASM 不可暴露任意 Fn）。
    #[must_use]
    pub const fn new(
        sample_impl: fn(f64) -> Result<Vector2, MathError>,
        d1_impl: fn(f64) -> Result<Option<Vector2>, MathError>,
        d2_impl: fn(f64) -> Result<Option<Vector2>, MathError>,
    ) -> Self {
        Self {
            sample_impl,
            d1_impl,
            d2_impl,
        }
    }
}

impl ParametricCurve2 for InlineFnCurve {
    fn sample(&self, t: f64) -> Result<Vector2, MathError> {
        (self.sample_impl)(self.clamp_domain(t))
    }

    fn derivative_analytic(&self, t: f64) -> Result<Option<Vector2>, MathError> {
        (self.d1_impl)(self.clamp_domain(t))
    }

    fn second_derivative_analytic(&self, t: f64) -> Result<Option<Vector2>, MathError> {
        (self.d2_impl)(self.clamp_domain(t))
    }
}
