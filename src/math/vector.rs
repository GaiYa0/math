//! **平面 / 空间向量**：`Copy`、栈分配；禁止隐式堆分配。
#![warn(missing_docs)]

use crate::math::error::MathError;
use crate::math::geometry;

/// 二维向量。
#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Vector2 {
    /// x 分量。
    pub x: f64,
    /// y 分量。
    pub y: f64,
}

impl Vector2 {
    /// 零向量。
    pub const ZERO: Self = Self { x: 0.0, y: 0.0 };

    /// 构造。
    #[must_use]
    pub const fn new(x: f64, y: f64) -> Self {
        Self { x, y }
    }

    /// 加法。
    #[must_use]
    pub fn add(self, o: Self) -> Self {
        Self {
            x: self.x + o.x,
            y: self.y + o.y,
        }
    }

    /// 减法。
    #[must_use]
    pub fn sub(self, o: Self) -> Self {
        Self {
            x: self.x - o.x,
            y: self.y - o.y,
        }
    }

    /// 标量乘法。
    #[must_use]
    pub fn mul_scalar(self, s: f64) -> Self {
        Self {
            x: self.x * s,
            y: self.y * s,
        }
    }

    /// 点积。
    #[must_use]
    pub fn dot(self, o: Self) -> f64 {
        self.x * o.x + self.y * o.y
    }

    /// 视作 $\mathbb{R}^2\subset\mathbb{R}^3$ 的叉积 z 分量。
    #[must_use]
    pub fn cross_scalar(self, o: Self) -> f64 {
        self.x * o.y - self.y * o.x
    }

    /// 欧氏长度。
    #[must_use]
    pub fn length(self) -> f64 {
        self.dot(self).sqrt()
    }

    /// 单位化；退化时返回零向量而不是 panic。
    #[must_use]
    pub fn normalize_or_zero(self) -> Self {
        let len = self.length();
        if len <= geometry::EPS_LEN {
            Self::ZERO
        } else {
            self.mul_scalar(1.0 / len)
        }
    }

    /// 线性插值。
    #[must_use]
    pub fn lerp(self, o: Self, t: f64) -> Self {
        self.mul_scalar(1.0 - t).add(o.mul_scalar(t))
    }

    /// 距离。
    #[must_use]
    pub fn distance(self, o: Self) -> f64 {
        self.sub(o).length()
    }

    /// 夹角（弧度），范围 $[0,\pi]$。
    #[must_use]
    pub fn angle_between(self, o: Self) -> f64 {
        let la = self.length();
        let lb = o.length();
        if la <= geometry::EPS_LEN || lb <= geometry::EPS_LEN {
            return 0.0;
        }
        let c = (self.dot(o) / (la * lb)).clamp(-1.0, 1.0);
        c.acos()
    }

    /// 有限性检测。
    pub fn assert_finite(self, ctx: &'static str) -> Result<Self, MathError> {
        if self.x.is_finite() && self.y.is_finite() {
            Ok(self)
        } else {
            Err(MathError::NonFinite(ctx))
        }
    }
}

/// 三维向量。
#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Vector3 {
    /// x 分量。
    pub x: f64,
    /// y 分量。
    pub y: f64,
    /// z 分量。
    pub z: f64,
}

impl Vector3 {
    /// 零向量。
    pub const ZERO: Self = Self {
        x: 0.0,
        y: 0.0,
        z: 0.0,
    };

    /// 构造。
    #[must_use]
    pub const fn new(x: f64, y: f64, z: f64) -> Self {
        Self { x, y, z }
    }

    /// 加法。
    #[must_use]
    pub fn add(self, o: Self) -> Self {
        Self {
            x: self.x + o.x,
            y: self.y + o.y,
            z: self.z + o.z,
        }
    }

    /// 减法。
    #[must_use]
    pub fn sub(self, o: Self) -> Self {
        Self {
            x: self.x - o.x,
            y: self.y - o.y,
            z: self.z - o.z,
        }
    }

    /// 标量乘法。
    #[must_use]
    pub fn mul_scalar(self, s: f64) -> Self {
        Self {
            x: self.x * s,
            y: self.y * s,
            z: self.z * s,
        }
    }

    /// 点积。
    #[must_use]
    pub fn dot(self, o: Self) -> f64 {
        self.x * o.x + self.y * o.y + self.z * o.z
    }

    /// 叉积。
    #[must_use]
    pub fn cross(self, o: Self) -> Self {
        Self {
            x: self.y * o.z - self.z * o.y,
            y: self.z * o.x - self.x * o.z,
            z: self.x * o.y - self.y * o.x,
        }
    }

    /// 长度。
    #[must_use]
    pub fn length(self) -> f64 {
        self.dot(self).sqrt()
    }

    /// 单位化；退化返回零。
    #[must_use]
    pub fn normalize_or_zero(self) -> Self {
        let len = self.length();
        if len <= geometry::EPS_LEN {
            Self::ZERO
        } else {
            self.mul_scalar(1.0 / len)
        }
    }

    /// 线性插值。
    #[must_use]
    pub fn lerp(self, o: Self, t: f64) -> Self {
        self.mul_scalar(1.0 - t).add(o.mul_scalar(t))
    }

    /// 距离。
    #[must_use]
    pub fn distance(self, o: Self) -> f64 {
        self.sub(o).length()
    }

    /// 夹角（弧度）。
    #[must_use]
    pub fn angle_between(self, o: Self) -> f64 {
        let la = self.length();
        let lb = o.length();
        if la <= geometry::EPS_LEN || lb <= geometry::EPS_LEN {
            return 0.0;
        }
        let c = (self.dot(o) / (la * lb)).clamp(-1.0, 1.0);
        c.acos()
    }

    /// 有限性检测。
    pub fn assert_finite(self, ctx: &'static str) -> Result<Self, MathError> {
        if self.x.is_finite() && self.y.is_finite() && self.z.is_finite() {
            Ok(self)
        } else {
            Err(MathError::NonFinite(ctx))
        }
    }
}
