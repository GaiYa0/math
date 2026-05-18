//! **wasm-bindgen 导出**：小而稳定的 ABI；批量几何数据通过 `&mut [f64]` 共享 TypedArray 缓冲区。
#![warn(missing_docs)]

use wasm_bindgen::prelude::*;

use crate::core::state::CurveKind;
use crate::math::bezier::CubicBezier;
use crate::utils::constants;
use crate::wasm::bridge;

fn js_err(e: crate::core::error::EngineError) -> JsValue {
    JsValue::from_str(&e.to_string())
}

fn resample_discrete_uniform(
    old_xy: &[f64],
    n0: usize,
    n: usize,
    out: &mut Vec<f64>,
) -> Result<(), crate::core::error::EngineError> {
    if n0 < 2 || n < 2 {
        return Err(crate::core::error::EngineError::Buffer(
            "resample_discrete_uniform: n".into(),
        ));
    }
    if old_xy.len() != n0 * 2 {
        return Err(crate::core::error::EngineError::Buffer(
            "resample_discrete_uniform: bad old len".into(),
        ));
    }
    out.resize(n * 2, 0.0);
    for j in 0..n {
        let u = j as f64 / (n - 1).max(1) as f64;
        let fidx = u * (n0 - 1) as f64;
        let i0 = fidx.floor() as usize;
        let i1 = (i0 + 1).min(n0 - 1);
        let w = (fidx - i0 as f64).clamp(0.0, 1.0);
        let b0 = i0 * 2;
        let b1 = i1 * 2;
        out[j * 2] = old_xy[b0].mul_add(1.0 - w, old_xy[b1] * w);
        out[j * 2 + 1] = old_xy[b0 + 1].mul_add(1.0 - w, old_xy[b1 + 1] * w);
    }
    Ok(())
}

/// ABI / 布局版本：宿主启动时必须校验。
#[wasm_bindgen(js_name = engineAbiVersion)]
#[must_use]
pub fn engine_abi_version() -> u32 {
    crate::utils::constants::ENGINE_ABI_VERSION
}

/// 心跳探测。
#[wasm_bindgen(js_name = pingEngine)]
pub fn ping_engine() -> bool {
    crate::utils::logger::wasm_log("curvature-space wasm ping");
    true
}

/// 显式引导（`wasm_start` 亦会调用；重复调用安全）。
#[wasm_bindgen(js_name = engineBootstrap)]
pub fn engine_bootstrap_js() -> Result<(), JsValue> {
    bridge::ensure_engine_started().map_err(js_err)
}

/// 帧 tick：`dt` 为秒。
#[wasm_bindgen(js_name = engineTick)]
pub fn engine_tick(dt_secs: f64) -> Result<(), JsValue> {
    bridge::with_engine_mut(|e| e.frame(dt_secs)).map_err(js_err)
}

/// 刷新曲线离散缓存（幂等）。
#[wasm_bindgen(js_name = generateCurve)]
pub fn generate_curve() -> Result<(), JsValue> {
    bridge::with_engine_mut(|e| e.cache.sync_from_curve(&e.state.curve).map_err(Into::into))
        .map_err(js_err)
}

/// 将交错 `[x,y,…]` 采样写入 `dst`（长度不足返回错误）。
#[wasm_bindgen(js_name = sampleCurveInto)]
pub fn sample_curve_into(dst: &mut [f64]) -> Result<(), JsValue> {
    bridge::with_engine_mut(|e| {
        e.cache.sync_from_curve(&e.state.curve)?;
        let n = e.cache.xy.len();
        let buf = dst
            .get_mut(..n)
            .ok_or_else(|| crate::core::error::EngineError::Buffer("sampleCurveInto dst".into()))?;
        buf.copy_from_slice(&e.cache.xy[..n]);
        Ok(())
    })
    .map_err(js_err)
}

/// 将交错切向 `[tx,ty,…]` 写入 `dst`（与 `sampleCurveInto` 等长）。
#[wasm_bindgen(js_name = sampleTangentInto)]
pub fn sample_tangent_into(dst: &mut [f64]) -> Result<(), JsValue> {
    bridge::with_engine_mut(|e| {
        e.cache.sync_from_curve(&e.state.curve)?;
        let n = e.cache.tangent_xy.len();
        let buf = dst
            .get_mut(..n)
            .ok_or_else(|| crate::core::error::EngineError::Buffer("sampleTangentInto dst".into()))?;
        buf.copy_from_slice(&e.cache.tangent_xy[..n]);
        Ok(())
    })
    .map_err(js_err)
}

/// 将交错法向 `[nx,ny,…]` 写入 `dst`。
#[wasm_bindgen(js_name = sampleNormalInto)]
pub fn sample_normal_into(dst: &mut [f64]) -> Result<(), JsValue> {
    bridge::with_engine_mut(|e| {
        e.cache.sync_from_curve(&e.state.curve)?;
        let n = e.cache.normal_xy.len();
        let buf = dst
            .get_mut(..n)
            .ok_or_else(|| crate::core::error::EngineError::Buffer("sampleNormalInto dst".into()))?;
        buf.copy_from_slice(&e.cache.normal_xy[..n]);
        Ok(())
    })
    .map_err(js_err)
}

/// 平坦控制点 `[x0,y0,…]`（至少 8 元）。
#[wasm_bindgen(js_name = sampleControlPointsInto)]
pub fn sample_control_points_into(dst: &mut [f64]) -> Result<(), JsValue> {
    bridge::with_engine_mut(|e| {
        let xy = &e.state.curve.control_xy;
        let n = xy.len().min(dst.len());
        dst[..n].copy_from_slice(&xy[..n]);
        Ok(())
    })
    .map_err(js_err)
}

/// 将曲率样本写入 `dst`。
#[wasm_bindgen(js_name = computeCurvatureInto)]
pub fn compute_curvature_into(dst: &mut [f64]) -> Result<(), JsValue> {
    bridge::with_engine_mut(|e| {
        e.cache.sync_from_curve(&e.state.curve)?;
        let n = e.cache.kappa.len();
        let buf = dst.get_mut(..n).ok_or_else(|| {
            crate::core::error::EngineError::Buffer("computeCurvatureInto dst".into())
        })?;
        buf.copy_from_slice(&e.cache.kappa[..n]);
        Ok(())
    })
    .map_err(js_err)
}

/// 当前曲线离散样本数（与 κ / tangent 数组对齐）。
#[wasm_bindgen(js_name = curveSampleCount)]
pub fn curve_sample_count() -> Result<usize, JsValue> {
    bridge::with_engine_mut(|e| Ok(e.state.curve.sample_count)).map_err(js_err)
}

/// 曲线逻辑 revision（与缓存失效对齐）。
#[wasm_bindgen(js_name = curveRevision)]
pub fn curve_revision() -> Result<u64, JsValue> {
    bridge::with_engine_mut(|e| Ok(e.state.curve.revision)).map_err(js_err)
}

/// 更新三次 Bézier 控制点 `idx ∈ {0,1,2,3}`。
#[wasm_bindgen(js_name = updateControlPoint)]
pub fn update_control_point(idx: u32, x: f64, y: f64) -> Result<(), JsValue> {
    bridge::with_engine_mut(|e| {
        if e.state.curve.kind != CurveKind::Bezier {
            return Err(crate::core::error::EngineError::Buffer(
                "updateControlPoint only valid in Bezier mode".into(),
            ));
        }
        let idx = usize::try_from(idx).map_err(|_| {
            crate::core::error::EngineError::Buffer("control idx conversion".into())
        })?;
        if idx > 3 {
            return Err(crate::core::error::EngineError::Buffer(
                "control index must be 0..=3".into(),
            ));
        }
        if !(x.is_finite() && y.is_finite()) {
            return Err(crate::core::error::EngineError::Math(
                crate::math::error::MathError::NonFinite("control point"),
            ));
        }
        let base = idx * 2;
        let xy = &mut e.state.curve.control_xy;
        if xy.len() < base + 2 {
            return Err(crate::core::error::EngineError::Buffer(
                "control_xy too short".into(),
            ));
        }
        xy[base] = x;
        xy[base + 1] = y;
        e.state.curve.bump_revision();
        e.cache.invalidate();
        Ok(())
    })
    .map_err(js_err)
}

/// `0`：Bézier 模式；`1`：离散宿主模式（从当前 Bézier 采样引导 `discrete_xy`）。
#[wasm_bindgen(js_name = setCurveKind)]
pub fn set_curve_kind(kind: u32) -> Result<(), JsValue> {
    bridge::with_engine_mut(|e| {
        match kind {
            0 => {
                e.state.curve.kind = CurveKind::Bezier;
            }
            1 => {
                let n = e.state.curve.sample_count.min(constants::MAX_CURVE_SAMPLES);
                if n < 2 {
                    return Err(crate::core::error::EngineError::Buffer(
                        "sample_count too small".into(),
                    ));
                }
                let bez = CubicBezier::try_from_curve_control_xy(&e.state.curve.control_xy)?;
                e.state.curve.discrete_xy.resize(n * 2, 0.0);
                bez.sample_into(n, &mut e.state.curve.discrete_xy)?;
                e.state.curve.kind = CurveKind::DiscreteHost;
                e.state.curve.bump_revision();
            }
            _ => {
                return Err(crate::core::error::EngineError::Buffer(
                    "curve kind must be 0 (Bezier) or 1 (DiscreteHost)".into(),
                ));
            }
        }
        e.cache.invalidate();
        Ok(())
    })
    .map_err(js_err)
}

/// 写入离散交错 `[x,y,…]`，长度须为 `2 * curveSampleCount()`；切换为 `DiscreteHost`。
#[wasm_bindgen(js_name = uploadDiscreteCurveInto)]
pub fn upload_discrete_curve_into(src: &[f64]) -> Result<(), JsValue> {
    bridge::with_engine_mut(|e| {
        let c = &mut e.state.curve;
        let n = c.sample_count.min(constants::MAX_CURVE_SAMPLES);
        if n < 2 {
            return Err(crate::core::error::EngineError::Buffer(
                "sample_count too small".into(),
            ));
        }
        let pairs = n * 2;
        if src.len() != pairs {
            return Err(crate::core::error::EngineError::Buffer(format!(
                "uploadDiscreteCurveInto: need {} floats, got {}",
                pairs,
                src.len()
            )));
        }
        for &v in src {
            if !v.is_finite() {
                return Err(crate::core::error::EngineError::Math(
                    crate::math::error::MathError::NonFinite("discrete sample"),
                ));
            }
        }
        c.discrete_xy.resize(pairs, 0.0);
        c.discrete_xy.copy_from_slice(src);
        c.kind = CurveKind::DiscreteHost;
        c.bump_revision();
        e.cache.invalidate();
        Ok(())
    })
    .map_err(js_err)
}

/// 设置离散样本数（`2..=4096`）；`DiscreteHost` 时对当前折线均匀重采样以保持形状连续。
#[wasm_bindgen(js_name = setCurveSampleCount)]
pub fn set_curve_sample_count(n: usize) -> Result<(), JsValue> {
    bridge::with_engine_mut(|e| {
        let n = n.max(2).min(constants::MAX_CURVE_SAMPLES);
        let c = &mut e.state.curve;
        if c.sample_count == n {
            return Ok(());
        }

        if c.kind == CurveKind::DiscreteHost && c.discrete_xy.len() == c.sample_count * 2 {
            let n0 = c.sample_count;
            let old = std::mem::take(&mut c.discrete_xy);
            c.sample_count = n;
            resample_discrete_uniform(&old, n0, n, &mut c.discrete_xy)?;
        } else {
            c.sample_count = n;
        }

        c.bump_revision();
        e.cache.invalidate();
        Ok(())
    })
    .map_err(js_err)
}
