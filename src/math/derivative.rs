//! 数值导数（冷路径）与切向辅助函数。
#![warn(missing_docs)]

use crate::math::error::MathError;
use crate::math::geometry;
use crate::math::parametric::ParametricCurve2;
use crate::math::vector::Vector2;

/// 中心差分一阶导数（标量函数）。
#[must_use]
pub fn scalar_derivative_central<F>(f: F, t: f64, h: f64) -> Result<f64, MathError>
where
    F: Fn(f64) -> f64,
{
    if !(t.is_finite() && h.is_finite()) || h.abs() <= f64::EPSILON {
        return Err(MathError::InvalidParameter(
            "derivative step must be finite and non-zero".into(),
        ));
    }
    let fp = f(t + h);
    let fm = f(t - h);
    if !(fp.is_finite() && fm.is_finite()) {
        return Err(MathError::NonFinite("scalar_derivative_central"));
    }
    Ok((fp - fm) / (2.0 * h))
}

/// 中心差分二阶导数。
#[must_use]
pub fn scalar_second_derivative_central<F>(f: F, t: f64, h: f64) -> Result<f64, MathError>
where
    F: Fn(f64) -> f64,
{
    if !(t.is_finite() && h.is_finite()) || h.abs() <= f64::EPSILON {
        return Err(MathError::InvalidParameter(
            "second derivative step invalid".into(),
        ));
    }
    let f0 = f(t);
    let fp = f(t + h);
    let fm = f(t - h);
    if !(f0.is_finite() && fp.is_finite() && fm.is_finite()) {
        return Err(MathError::NonFinite("scalar_second_derivative_central"));
    }
    Ok((fp - 2.0 * f0 + fm) / (h * h))
}

/// 参数曲线单位切向（优先解析导数，退化则中心差分）。
pub fn tangent_numeric<C: ParametricCurve2 + ?Sized>(
    curve: &C,
    t: f64,
    h: f64,
) -> Result<Vector2, MathError> {
    let t = curve.clamp_domain(t);

    if let Ok(Some(v)) = curve.derivative_analytic(t) {
        let vn = v.normalize_or_zero();
        if vn.length() > geometry::EPS_LEN {
            return Ok(vn);
        }
    }

    let hh = h.max(1e-6);
    let vp = curve.sample(t + hh)?;
    let vm = curve.sample(t - hh)?;
    let d = vp.sub(vm).mul_scalar(1.0 / (2.0 * hh));
    let n = d.normalize_or_zero();
    if n.length() <= geometry::EPS_LEN {
        return Err(MathError::Degenerate);
    }
    Ok(n)
}
