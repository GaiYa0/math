//! **平面曲率** $\kappa=\dfrac{|x'y''-y'x''|}{(x'^2+y'^2)^{3/2}}$。
#![warn(missing_docs)]

use crate::math::error::MathError;
use crate::math::geometry::{self, EPS_KAPPA};
use crate::math::parametric::ParametricCurve2;
use crate::math::vector::Vector2;

/// 由一阶 / 二阶导向量计算曲率（$\ge 0$）。
#[must_use]
pub fn plane_curve_curvature_primes(r_prime: Vector2, r_double_prime: Vector2) -> Result<f64, MathError> {
    let cross_z = r_prime.cross_scalar(r_double_prime);
    let speed_sq = r_prime.dot(r_prime);
    if !cross_z.is_finite() || !speed_sq.is_finite() {
        return Err(MathError::NonFinite("plane_curve_curvature_primes"));
    }
    if speed_sq <= geometry::EPS_LEN * geometry::EPS_LEN {
        return Ok(0.0);
    }
    let speed = speed_sq.sqrt();
    let kappa = cross_z.abs() / speed_sq.mul_add(speed, 0.0); // speed^3
    if !kappa.is_finite() {
        return Err(MathError::NonFinite("kappa"));
    }
    Ok(kappa)
}

/// 带符号平面曲率：$\kappa=\dfrac{x'y''-y'x''}{(x'^2+y'^2)^{3/2}}$。
#[must_use]
pub fn plane_curve_signed_curvature_primes(
    r_prime: Vector2,
    r_double_prime: Vector2,
) -> Result<f64, MathError> {
    let cross_z = r_prime.cross_scalar(r_double_prime);
    let speed_sq = r_prime.dot(r_prime);
    if !cross_z.is_finite() || !speed_sq.is_finite() {
        return Err(MathError::NonFinite("plane_curve_signed_curvature_primes"));
    }
    if speed_sq <= geometry::EPS_LEN * geometry::EPS_LEN {
        return Ok(0.0);
    }
    let speed = speed_sq.sqrt();
    let kappa = cross_z / speed_sq.mul_add(speed, 0.0);
    if !kappa.is_finite() {
        return Err(MathError::NonFinite("signed_kappa"));
    }
    Ok(kappa)
}

/// 显式图 $y=f(x)$：$\kappa=\dfrac{y''}{(1+y'^2)^{3/2}}$（带符号）。
#[must_use]
pub fn signed_curvature_explicit_y_of_x(y_prime: f64, y_double_prime: f64) -> Result<f64, MathError> {
    let denom = (1.0 + y_prime * y_prime).powf(1.5);
    if !denom.is_finite() {
        return Err(MathError::NonFinite("explicit_y denom"));
    }
    if denom <= geometry::EPS_LEN {
        return Ok(0.0);
    }
    let kappa = y_double_prime / denom;
    if !kappa.is_finite() {
        return Err(MathError::NonFinite("explicit_y kappa"));
    }
    Ok(kappa)
}

/// 显式函数的曲率幅值。
#[must_use]
pub fn curvature_explicit_y_of_x(y_prime: f64, y_double_prime: f64) -> Result<f64, MathError> {
    signed_curvature_explicit_y_of_x(y_prime, y_double_prime).map(f64::abs)
}

/// 数值中心差分曲率（任意 `ParametricCurve2`）。
pub fn curvature_at_numeric<C: ParametricCurve2 + ?Sized>(
    curve: &C,
    t: f64,
    h: f64,
) -> Result<f64, MathError> {
    let t = curve.clamp_domain(t);
    let hh = h.max(1e-6);
    let rm = curve.sample((t - hh).clamp(0.0, 1.0))?;
    let r0 = curve.sample(t)?;
    let rp = curve.sample((t + hh).clamp(0.0, 1.0))?;
    let d1 = rp.sub(rm).mul_scalar(1.0 / (2.0 * hh));
    let d2 = rp.sub(r0.mul_scalar(2.0)).add(rm).mul_scalar(1.0 / (hh * hh));
    plane_curve_curvature_primes(d1, d2)
}

/// 曲线上一点：优先解析导数，否则退回数值差分。
pub fn curvature_at<C: ParametricCurve2 + ?Sized>(curve: &C, t: f64, h: f64) -> Result<f64, MathError> {
    let t = curve.clamp_domain(t);
    match (
        curve.derivative_analytic(t)?,
        curve.second_derivative_analytic(t)?,
    ) {
        (Some(d1), Some(d2)) => plane_curve_curvature_primes(d1, d2),
        _ => curvature_at_numeric(curve, t, h),
    }
}

/// 曲率半径 $R=1/\kappa$（$\kappa \approx 0$ 返回 `None`）。
#[must_use]
pub fn radius_of_curvature(kappa: f64) -> Option<f64> {
    if !kappa.is_finite() || kappa.abs() < EPS_KAPPA {
        None
    } else {
        Some(1.0 / kappa)
    }
}

/// 批量采样曲率（写入预分配切片，`ts` 与 `out_kappa` 等长）。
pub fn curvature_samples_at_ts<F>(ts: &[f64], mut deriv: F, out_kappa: &mut [f64]) -> Result<(), MathError>
where
    F: FnMut(f64) -> Result<(Vector2, Vector2), MathError>,
{
    if ts.len() != out_kappa.len() {
        return Err(MathError::InvalidParameter(
            "ts/out_kappa length mismatch".into(),
        ));
    }
    for (i, &t) in ts.iter().enumerate() {
        let (p1, p2) = deriv(t)?;
        let k = plane_curve_curvature_primes(p1, p2)?;
        let v = out_kappa.get_mut(i).ok_or_else(|| {
            MathError::InvalidParameter("kappa buffer index".into())
        })?;
        *v = k;
    }
    Ok(())
}
