//! **曲率计算缓存**：`revision` 驱动脏标记；拖拽控制点后仅重算受影响通道。
#![warn(missing_docs)]

use crate::core::state::{CurveKind, CurveState};
use crate::math::bezier::CubicBezier;
use crate::math::curvature;
use crate::math::error::MathError;
use crate::math::frenet;
use crate::math::geometry;
use crate::math::vector::Vector2;
use crate::utils::constants;

/// 与 `CurveState.revision` 对齐的数值侧缓存。
#[derive(Clone, Debug)]
pub struct CurveComputeCache {
    revision_source: u64,
    sample_count: usize,
    /// 交错采样 `[x,y,…]`。
    pub xy: Vec<f64>,
    /// 与各采样参数对齐的曲率幅值。
    pub kappa: Vec<f64>,
    /// 符号曲率。
    pub signed_kappa: Vec<f64>,
    /// 单位切向交错 `[tx,ty,…]`。
    pub tangent_xy: Vec<f64>,
    /// 单位法向交错 `[nx,ny,…]`。
    pub normal_xy: Vec<f64>,
}

impl Default for CurveComputeCache {
    fn default() -> Self {
        Self::new()
    }
}

impl CurveComputeCache {
    /// 空缓存（延迟分配）。
    #[must_use]
    pub fn new() -> Self {
        Self {
            revision_source: u64::MAX,
            sample_count: 0,
            xy: Vec::new(),
            kappa: Vec::new(),
            signed_kappa: Vec::new(),
            tangent_xy: Vec::new(),
            normal_xy: Vec::new(),
        }
    }

    /// 当前缓存对应的曲线 revision（未同步时为 `u64::MAX`）。
    #[must_use]
    pub fn revision_applied(&self) -> u64 {
        self.revision_source
    }

    fn ensure_lens(&mut self, n: usize) -> Result<(), MathError> {
        let pairs = n.checked_mul(2).ok_or_else(|| {
            MathError::InvalidParameter("curve cache len overflow".into())
        })?;
        if self.xy.len() != pairs {
            self.xy.resize(pairs, 0.0);
        }
        if self.kappa.len() != n {
            self.kappa.resize(n, 0.0);
        }
        if self.signed_kappa.len() != n {
            self.signed_kappa.resize(n, 0.0);
        }
        if self.tangent_xy.len() != pairs {
            self.tangent_xy.resize(pairs, 0.0);
        }
        if self.normal_xy.len() != pairs {
            self.normal_xy.resize(pairs, 0.0);
        }
        Ok(())
    }

    fn pos_disc(slice: &[f64], i: usize) -> Vector2 {
        let b = i * 2;
        Vector2::new(slice[b], slice[b + 1])
    }

    fn fill_kappa_frame(&mut self, i: usize, d1: Vector2, d2: Vector2) {
        let k = curvature::plane_curve_curvature_primes(d1, d2).unwrap_or(0.0);
        let sk = curvature::plane_curve_signed_curvature_primes(d1, d2).unwrap_or(0.0);

        let frame = frenet::frame_from_derivatives(d1, d2).unwrap_or_else(|_| {
            let tangent = d1.normalize_or_zero();
            let t_use = if tangent.length() > geometry::EPS_LEN {
                tangent
            } else {
                Vector2::new(1.0, 0.0)
            };
            let perp = Vector2::new(-t_use.y, t_use.x);
            let sign = if sk >= 0.0 { 1.0 } else { -1.0 };
            let mut normal = perp.mul_scalar(sign).normalize_or_zero();
            if normal.length() <= geometry::EPS_LEN {
                normal = perp.normalize_or_zero();
            }
            if normal.length() <= geometry::EPS_LEN {
                normal = Vector2::new(0.0, 1.0);
            }
            frenet::FrenetFrame2 {
                tangent: t_use,
                normal,
                signed_curvature: sk,
            }
        });

        self.kappa[i] = k;
        self.signed_kappa[i] = sk;
        let base = i * 2;
        self.tangent_xy[base] = frame.tangent.x;
        self.tangent_xy[base + 1] = frame.tangent.y;
        self.normal_xy[base] = frame.normal.x;
        self.normal_xy[base + 1] = frame.normal.y;
    }

    /// 离散宿主曲线：均匀参数 \(t=i/(n-1)\)，有限差分近似 \(\mathbf r',\mathbf r''\)。
    fn sync_discrete_host(&mut self, curve: &CurveState, n: usize) -> Result<(), MathError> {
        self.ensure_lens(n)?;
        self.xy.copy_from_slice(&curve.discrete_xy[..n * 2]);

        let h = 1.0 / ((n - 1).max(1) as f64);

        for i in 0..n {
            let r0 = Self::pos_disc(&curve.discrete_xy, i);
            let (d1, d2) = if n == 2 {
                let r1 = Self::pos_disc(&curve.discrete_xy, 1);
                let d1 = r1.sub(r0).mul_scalar(1.0 / h);
                (d1, Vector2::ZERO)
            } else if i == 0 {
                let r1 = Self::pos_disc(&curve.discrete_xy, 1);
                let r2 = Self::pos_disc(&curve.discrete_xy, 2);
                let d1 = r1.sub(r0).mul_scalar(1.0 / h);
                let d2 = r2.sub(r1.mul_scalar(2.0)).add(r0).mul_scalar(1.0 / (h * h));
                (d1, d2)
            } else if i == n - 1 {
                let rm = Self::pos_disc(&curve.discrete_xy, i - 1);
                let rmm = Self::pos_disc(&curve.discrete_xy, i - 2);
                let d1 = r0.sub(rm).mul_scalar(1.0 / h);
                let d2 = r0.sub(rm.mul_scalar(2.0)).add(rmm).mul_scalar(1.0 / (h * h));
                (d1, d2)
            } else {
                let rm = Self::pos_disc(&curve.discrete_xy, i - 1);
                let rp = Self::pos_disc(&curve.discrete_xy, i + 1);
                let d1 = rp.sub(rm).mul_scalar(1.0 / (2.0 * h));
                let d2 = rp.sub(r0.mul_scalar(2.0)).add(rm).mul_scalar(1.0 / (h * h));
                (d1, d2)
            };

            self.fill_kappa_frame(i, d1, d2);
        }

        Ok(())
    }

    /// 若 `curve` 未变更且采样数一致则跳过；否则重填。
    pub fn sync_from_curve(&mut self, curve: &CurveState) -> Result<(), MathError> {
        curve.validate()?;
        let n = curve.sample_count.min(constants::MAX_CURVE_SAMPLES);
        if n < 2 {
            return Err(MathError::InvalidParameter(
                "sync_from_curve: sample_count".into(),
            ));
        }

        if self.revision_source == curve.revision && self.sample_count == n {
            return Ok(());
        }

        match curve.kind {
            CurveKind::DiscreteHost => {
                self.sync_discrete_host(curve, n)?;
            }
            CurveKind::Bezier => {
                let bez = CubicBezier::try_from_curve_control_xy(&curve.control_xy)?;
                self.ensure_lens(n)?;
                bez.sample_into(n, &mut self.xy)?;

                for i in 0..n {
                    let t = i as f64 / (n - 1).max(1) as f64;
                    let d1 = bez.derivative(t);
                    let d2 = bez.second_derivative(t);
                    self.fill_kappa_frame(i, d1, d2);
                }
            }
        }

        self.revision_source = curve.revision;
        self.sample_count = n;
        Ok(())
    }

    /// 强制失效。
    pub fn invalidate(&mut self) {
        self.revision_source = u64::MAX;
    }
}
