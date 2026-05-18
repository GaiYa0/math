//! 几何辅助：阈值、夹紧、近似相等。
#![warn(missing_docs)]

/// 向量长度数值阈值（退化判定）。
pub const EPS_LEN: f64 = 1e-14;

/// 曲率阈值（接近直线）。
pub const EPS_KAPPA: f64 = 1e-10;

/// $t$ 参数夹紧到 $[0,1]$。
#[must_use]
pub fn clamp_unit_t(t: f64) -> f64 {
    if !t.is_finite() {
        return 0.0;
    }
    t.clamp(0.0, 1.0)
}

/// 近似相等。
#[must_use]
pub fn approx_eq(a: f64, b: f64, eps: f64) -> bool {
    (a - b).abs() <= eps
}

/// 线段上最近点的参数 $u\in[0,1]$（$\mathbf{p}=(1-u)\mathbf{a}+u\mathbf{b}$）。
#[must_use]
pub fn closest_point_on_segment_param(ax: f64, ay: f64, bx: f64, by: f64, px: f64, py: f64) -> f64 {
    let abx = bx - ax;
    let aby = by - ay;
    let apx = px - ax;
    let apy = py - ay;
    let ab_len_sq = abx * abx + aby * aby;
    if ab_len_sq <= EPS_LEN * EPS_LEN {
        return 0.0;
    }
    let t = (apx * abx + apy * aby) / ab_len_sq;
    clamp_unit_t(t)
}

/// 点到线段距离。
#[must_use]
pub fn point_segment_distance(ax: f64, ay: f64, bx: f64, by: f64, px: f64, py: f64) -> f64 {
    let u = closest_point_on_segment_param(ax, ay, bx, by, px, py);
    let qx = ax + u * (bx - ax);
    let qy = ay + u * (by - ay);
    let dx = px - qx;
    let dy = py - qy;
    (dx * dx + dy * dy).sqrt()
}

/// 将矩形包围盒扩大以包含点 $(x,y)$。
pub fn expand_bbox(
    min_x: &mut f64,
    min_y: &mut f64,
    max_x: &mut f64,
    max_y: &mut f64,
    x: f64,
    y: f64,
) {
    if x < *min_x {
        *min_x = x;
    }
    if y < *min_y {
        *min_y = y;
    }
    if x > *max_x {
        *max_x = x;
    }
    if y > *max_y {
        *max_y = y;
    }
}
