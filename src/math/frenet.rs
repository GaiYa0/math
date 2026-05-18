//! **平面 Frenet 标架**：单位切向、法向、带符号曲率与弯曲方向。
#![warn(missing_docs)]

use crate::math::curvature::plane_curve_signed_curvature_primes;
use crate::math::error::MathError;
use crate::math::geometry;
use crate::math::parametric::ParametricCurve2;
use crate::math::vector::Vector2;

/// Frenet 标架（$\mathbf{T},\mathbf{N}$）及符号曲率 $\kappa$。
#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct FrenetFrame2 {
    /// 单位切向。
    pub tangent: Vector2,
    /// 单位法向（指向曲率中心一侧，见构造逻辑）。
    pub normal: Vector2,
    /// 带符号曲率（$\kappa$，右手系下 $z$ 轴朝外）。
    pub signed_curvature: f64,
}

/// 由 $ \mathbf{r}'(t),\mathbf{r}''(t)$ 构造局部标架。
#[must_use]
pub fn frame_from_derivatives(r_prime: Vector2, r_double_prime: Vector2) -> Result<FrenetFrame2, MathError> {
    let signed_k = plane_curve_signed_curvature_primes(r_prime, r_double_prime)?;
    let speed = r_prime.length();
    if speed <= geometry::EPS_LEN {
        return Err(MathError::Degenerate);
    }
    let tangent = r_prime.mul_scalar(1.0 / speed).assert_finite("frenet T")?;
    // CCW 垂直向量 $(-T_y,T_x)$；按符号曲率翻转使 $\mathrm{d}\mathbf{T}/\mathrm{d}s$ 与 $\kappa\mathbf{N}$ 一致。
    let perp_ccw = Vector2::new(-tangent.y, tangent.x);
    let sign = if signed_k >= 0.0 { 1.0 } else { -1.0 };
    let normal = perp_ccw.mul_scalar(sign).normalize_or_zero();
    if normal.length() <= geometry::EPS_LEN {
        return Err(MathError::Degenerate);
    }
    Ok(FrenetFrame2 {
        tangent,
        normal,
        signed_curvature: signed_k,
    })
}

/// 从解析导数优先、否则中心差分的参数曲线取标架。
pub fn frame_at_parametric<C: ParametricCurve2 + ?Sized>(
    curve: &C,
    t: f64,
    h: f64,
) -> Result<FrenetFrame2, MathError> {
    let t = curve.clamp_domain(t);
    let maybe_d1 = curve.derivative_analytic(t)?;
    let maybe_d2 = curve.second_derivative_analytic(t)?;
    if let (Some(d1), Some(d2)) = (maybe_d1, maybe_d2) {
        return frame_from_derivatives(d1, d2);
    }
    let hh = h.max(1e-6);
    let rm = curve.sample(t - hh)?;
    let r0 = curve.sample(t)?;
    let rp = curve.sample(t + hh)?;
    let d1 = rp.sub(rm).mul_scalar(1.0 / (2.0 * hh));
    let d2 = rp.sub(r0.mul_scalar(2.0)).add(rm).mul_scalar(1.0 / (hh * hh));
    frame_from_derivatives(d1, d2)
}

/// 曲率方向：$\mathrm{sign}(\mathbf{r}'\times\mathbf{r}'')$（平面 scalar）。
#[must_use]
pub fn curvature_turn_sign(r_prime: Vector2, r_double_prime: Vector2) -> f64 {
    let c = r_prime.cross_scalar(r_double_prime);
    if c > geometry::EPS_LEN {
        1.0
    } else if c < -geometry::EPS_LEN {
        -1.0
    } else {
        0.0
    }
}

/// 仅单位切向（轻量路径）。
pub fn unit_tangent_from_curve<C: ParametricCurve2 + ?Sized>(
    curve: &C,
    t: f64,
    h: f64,
) -> Result<Vector2, MathError> {
    crate::math::derivative::tangent_numeric(curve, t, h)
}

/// 便捷：某参数处的曲率半径（取绝对曲率）。
#[must_use]
pub fn osculating_radius(frame: FrenetFrame2) -> Option<f64> {
    crate::math::curvature::radius_of_curvature(frame.signed_curvature.abs())
}
