//! **二次 / 三次 Bézier**：De Casteljau、均匀采样、解析导数（供曲率 / Frenet 直接使用）。
#![warn(missing_docs)]

use crate::math::error::MathError;
use crate::math::geometry;
use crate::math::parametric::ParametricCurve2;
use crate::math::vector::Vector2;

/// 二次 Bézier（控制点 $P_0,P_1,P_2$）。
#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct QuadraticBezier {
    /// $P_0$
    pub p0: Vector2,
    /// $P_1$
    pub p1: Vector2,
    /// $P_2$
    pub p2: Vector2,
}

impl QuadraticBezier {
    /// De Casteljau 求值。
    #[must_use]
    pub fn eval_de_casteljau(&self, t: f64) -> Vector2 {
        let t = geometry::clamp_unit_t(t);
        let q0 = self.p0.lerp(self.p1, t);
        let q1 = self.p1.lerp(self.p2, t);
        q0.lerp(q1, t)
        // 等价：u^2 P0 + 2 u t P1 + t^2 P2
    }

    /// 一阶导：$2((1-t)(P_1-P_0)+t(P_2-P_1))$
    #[must_use]
    pub fn derivative(&self, t: f64) -> Vector2 {
        let t = geometry::clamp_unit_t(t);
        let u = 1.0 - t;
        self.p1.sub(self.p0).mul_scalar(2.0 * u).add(self.p2.sub(self.p1).mul_scalar(2.0 * t))
    }

    /// 二阶导：$2(P_2-2P_1+P_0)$（常向量）。
    #[must_use]
    pub fn second_derivative(&self) -> Vector2 {
        self.p2.sub(self.p1.mul_scalar(2.0)).add(self.p0)
    }

    /// 将 `count` 个样本写入 `out_xy`（交错 `[x,y,…]`），长度须为 `2*count`。
    pub fn sample_into(&self, count: usize, out_xy: &mut [f64]) -> Result<(), MathError> {
        if count < 2 {
            return Err(MathError::InvalidParameter(
                "quadratic sample count must be >= 2".into(),
            ));
        }
        let need = count.checked_mul(2).ok_or_else(|| {
            MathError::InvalidParameter("quadratic sample buffer overflow".into())
        })?;
        if out_xy.len() < need {
            return Err(MathError::InvalidParameter(
                "quadratic out_xy too small".into(),
            ));
        }
        let slice = out_xy
            .get_mut(..need)
            .ok_or_else(|| MathError::InvalidParameter("quadratic slice".into()))?;
        for i in 0..count {
            let t = i as f64 / (count - 1) as f64;
            let p = self.eval_de_casteljau(t);
            let base = i * 2;
            slice[base] = p.x;
            slice[base + 1] = p.y;
        }
        Ok(())
    }
}

impl ParametricCurve2 for QuadraticBezier {
    fn sample(&self, t: f64) -> Result<Vector2, MathError> {
        self.eval_de_casteljau(t).assert_finite("quadratic sample")
    }

    fn derivative_analytic(&self, t: f64) -> Result<Option<Vector2>, MathError> {
        Ok(Some(self.derivative(t).assert_finite("quadratic d1")?))
    }

    fn second_derivative_analytic(&self, _t: f64) -> Result<Option<Vector2>, MathError> {
        Ok(Some(self.second_derivative().assert_finite("quadratic d2")?))
    }
}

/// 三次 Bézier。
#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct CubicBezier {
    /// $P_0$
    pub p0: Vector2,
    /// $P_1$
    pub p1: Vector2,
    /// $P_2$
    pub p2: Vector2,
    /// $P_3$
    pub p3: Vector2,
}

impl CubicBezier {
    /// 从状态树控制点 `[x0,y0,…]` 构造（至少前 8 元）。
    #[must_use]
    pub fn try_from_curve_control_xy(slice: &[f64]) -> Result<Self, MathError> {
        if slice.len() < 8 {
            return Err(MathError::InvalidParameter(
                "cubic bezier needs 8 floats".into(),
            ));
        }
        Ok(Self {
            p0: Vector2::new(slice[0], slice[1]).assert_finite("cubic p0")?,
            p1: Vector2::new(slice[2], slice[3]).assert_finite("cubic p1")?,
            p2: Vector2::new(slice[4], slice[5]).assert_finite("cubic p2")?,
            p3: Vector2::new(slice[6], slice[7]).assert_finite("cubic p3")?,
        })
    }

    /// De Casteljau。
    #[must_use]
    pub fn eval_de_casteljau(&self, t: f64) -> Vector2 {
        let t = geometry::clamp_unit_t(t);
        let q01 = self.p0.lerp(self.p1, t);
        let q12 = self.p1.lerp(self.p2, t);
        let q23 = self.p2.lerp(self.p3, t);
        let q012 = q01.lerp(q12, t);
        let q123 = q12.lerp(q23, t);
        q012.lerp(q123, t)
    }

    /// 展开式求值（与 De Casteljau 数值等价，便于核对）。
    #[must_use]
    pub fn eval_basis(&self, t: f64) -> Vector2 {
        let t = geometry::clamp_unit_t(t);
        let u = 1.0 - t;
        let uu = u * u;
        let tt = t * t;
        self.p0
            .mul_scalar(uu * u)
            .add(self.p1.mul_scalar(3.0 * uu * t))
            .add(self.p2.mul_scalar(3.0 * u * tt))
            .add(self.p3.mul_scalar(tt * t))
    }

    /// 一阶导。
    #[must_use]
    pub fn derivative(&self, t: f64) -> Vector2 {
        let t = geometry::clamp_unit_t(t);
        let u = 1.0 - t;
        let uu = u * u;
        let tt = t * t;
        self.p1
            .sub(self.p0)
            .mul_scalar(3.0 * uu)
            .add(self.p2.sub(self.p1).mul_scalar(6.0 * u * t))
            .add(self.p3.sub(self.p2).mul_scalar(3.0 * tt))
    }

    /// 二阶导。
    #[must_use]
    pub fn second_derivative(&self, t: f64) -> Vector2 {
        let t = geometry::clamp_unit_t(t);
        let u = 1.0 - t;
        self.p2
            .sub(self.p1.mul_scalar(2.0))
            .add(self.p0)
            .mul_scalar(6.0 * u)
            .add(
                self.p3
                    .sub(self.p2.mul_scalar(2.0))
                    .add(self.p1)
                    .mul_scalar(6.0 * t),
            )
    }

    /// 均匀采样写入交错缓冲。
    pub fn sample_into(&self, count: usize, out_xy: &mut [f64]) -> Result<(), MathError> {
        if count < 2 {
            return Err(MathError::InvalidParameter(
                "cubic sample count must be >= 2".into(),
            ));
        }
        let need = count.checked_mul(2).ok_or_else(|| {
            MathError::InvalidParameter("cubic sample buffer overflow".into())
        })?;
        if out_xy.len() < need {
            return Err(MathError::InvalidParameter("cubic out_xy too small".into()));
        }
        let slice = out_xy
            .get_mut(..need)
            .ok_or_else(|| MathError::InvalidParameter("cubic slice".into()))?;
        for i in 0..count {
            let s = i as f64 / (count - 1) as f64;
            let p = self.eval_de_casteljau(s).assert_finite("cubic sample pt")?;
            let base = i * 2;
            slice[base] = p.x;
            slice[base + 1] = p.y;
        }
        Ok(())
    }
}

impl ParametricCurve2 for CubicBezier {
    fn sample(&self, t: f64) -> Result<Vector2, MathError> {
        self.eval_basis(t).assert_finite("cubic sample")
    }

    fn derivative_analytic(&self, t: f64) -> Result<Option<Vector2>, MathError> {
        Ok(Some(self.derivative(t).assert_finite("cubic d1")?))
    }

    fn second_derivative_analytic(&self, t: f64) -> Result<Option<Vector2>, MathError> {
        Ok(Some(self.second_derivative(t).assert_finite("cubic d2")?))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cubic_de_casteljau_matches_ends() {
        let c = CubicBezier {
            p0: Vector2::new(0.0, 0.0),
            p1: Vector2::new(1.0, 0.0),
            p2: Vector2::new(1.0, 1.0),
            p3: Vector2::new(0.0, 1.0),
        };
        let e0 = c.eval_de_casteljau(0.0);
        let e1 = c.eval_de_casteljau(1.0);
        assert!((e0.x - c.p0.x).abs() < 1e-9 && (e0.y - c.p0.y).abs() < 1e-9);
        assert!((e1.x - c.p3.x).abs() < 1e-9 && (e1.y - c.p3.y).abs() < 1e-9);
    }
}
