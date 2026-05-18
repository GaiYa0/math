//! **统一状态树**：单向数据流（Engine 独占写入权）；外部通过意图 API 变更。
#![warn(missing_docs)]

/// 实验区曲线语义：Bézier 控制点 或 宿主上传的离散采样。
#[derive(Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum CurveKind {
    /// 三次 Bézier，`control_xy` 权威。
    #[default]
    Bezier,
    /// 交错 `[x,y,…]`，`discrete_xy.len() == 2 * sample_count`。
    DiscreteHost,
}

/// Bézier 控制点或宿主离散曲线（平坦缓冲）。
#[derive(Clone, Debug)]
pub struct CurveState {
    pub kind: CurveKind,
    /// 至少 8 个元素表示三次 Bézier 四点（`Bezier` 模式权威）。
    pub control_xy: Vec<f64>,
    /// `DiscreteHost`：与 `sample_count` 对齐的交错 xy。
    pub discrete_xy: Vec<f64>,
    pub sample_count: usize,
    /// 任意曲线相关变动递增，用于缓存失效。
    pub revision: u64,
}

impl CurveState {
    /// 默认一段平滑三次曲线（世界坐标单位）。
    #[must_use]
    pub fn default_cubic() -> Self {
        Self {
            kind: CurveKind::Bezier,
            control_xy: vec![
                -220.0, -40.0, -90.0, 140.0, 90.0, -160.0, 210.0, 60.0,
            ],
            discrete_xy: Vec::new(),
            sample_count: 96,
            revision: 0,
        }
    }

    /// 模式相关边界检查。
    pub fn validate(&self) -> Result<(), crate::math::error::MathError> {
        use crate::math::error::MathError;
        if self.sample_count < 2 {
            return Err(MathError::InvalidParameter(
                "sample_count must be >= 2".into(),
            ));
        }
        match self.kind {
            CurveKind::Bezier => {
                if self.control_xy.len() < 8 {
                    return Err(MathError::InvalidParameter(
                        "cubic bezier requires at least 8 floats".into(),
                    ));
                }
            }
            CurveKind::DiscreteHost => {
                let need = self.sample_count.checked_mul(2).ok_or_else(|| {
                    MathError::InvalidParameter("discrete_xy len overflow".into())
                })?;
                if self.discrete_xy.len() != need {
                    return Err(MathError::InvalidParameter(format!(
                        "discrete_xy len {} != 2*sample_count {}",
                        self.discrete_xy.len(),
                        need,
                    )));
                }
                for &v in &self.discrete_xy {
                    if !v.is_finite() {
                        return Err(MathError::NonFinite("discrete_xy"));
                    }
                }
            }
        }
        Ok(())
    }

    pub fn bump_revision(&mut self) {
        self.revision = self.revision.wrapping_add(1);
    }
}

/// 曲率统计摘要（引擎侧缓存旁路）。
#[derive(Clone, Debug, Default)]
pub struct CurvatureState {
    pub last_peak_kappa: f64,
}

#[derive(Clone, Debug, Default)]
pub struct UiState {
    pub reduced_motion: bool,
}

#[derive(Clone, Debug, Default)]
pub struct AnimationState {
    pub global_time: f64,
    pub velocity_blend: f64,
}

#[derive(Clone, Debug)]
pub struct InteractionState {
    pub dragging_control_index: Option<u8>,
    pub hover_control_index: Option<u8>,
}

impl Default for InteractionState {
    fn default() -> Self {
        Self {
            dragging_control_index: None,
            hover_control_index: None,
        }
    }
}

#[derive(Clone, Debug, Default)]
pub struct SceneState {
    pub active_scene_id: u32,
}

/// 全局快照（数学实时引擎视角）。
#[derive(Clone, Debug)]
pub struct GlobalState {
    pub curve: CurveState,
    pub curvature: CurvatureState,
    pub ui: UiState,
    pub animation: AnimationState,
    pub interaction: InteractionState,
    pub scene: SceneState,
}

impl Default for GlobalState {
    fn default() -> Self {
        Self {
            curve: CurveState::default_cubic(),
            curvature: CurvatureState::default(),
            ui: UiState::default(),
            animation: AnimationState::default(),
            interaction: InteractionState::default(),
            scene: SceneState::default(),
        }
    }
}
