//! 数学内核：向量 / Bézier / 曲率 / Frenet — **零外部代数依赖**。
#![warn(missing_docs)]

pub mod bezier;
pub mod curvature;
pub mod derivative;
pub mod error;
pub mod frenet;
pub mod geometry;
pub mod parametric;
pub mod vector;

pub use bezier::{CubicBezier, QuadraticBezier};
pub use curvature::{
    curvature_at, curvature_at_numeric, curvature_explicit_y_of_x, curvature_samples_at_ts,
    plane_curve_curvature_primes, plane_curve_signed_curvature_primes, radius_of_curvature,
    signed_curvature_explicit_y_of_x,
};
pub use derivative::{scalar_derivative_central, scalar_second_derivative_central, tangent_numeric};
pub use error::MathError;
pub use frenet::{
    frame_at_parametric, frame_from_derivatives, osculating_radius, unit_tangent_from_curve,
    curvature_turn_sign, FrenetFrame2,
};
pub use geometry::*;
pub use parametric::{InlineFnCurve, ParametricCurve2};
pub use vector::{Vector2, Vector3};

/// 内核就绪探针（可与宿主特性开关联动）。
#[must_use]
pub fn math_engine_ready() -> bool {
    true
}
