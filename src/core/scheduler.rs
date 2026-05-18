//! **调度器**：可变时间步 + 固定子步（semi-fixed）；动画与数值积分共享时钟语义。
#![warn(missing_docs)]

use crate::core::error::EngineError;

/// 调度策略参数。
#[derive(Clone, Debug)]
pub struct SchedulerConfig {
    /// 固定子步上限（秒）；`<= 0` 则禁用固定子步回调。
    pub fixed_dt: f64,
    /// 单帧积分累计上限（防止螺旋死亡）。
    pub max_accumulator: f64,
}

impl Default for SchedulerConfig {
    fn default() -> Self {
        Self {
            fixed_dt: 1.0 / 120.0,
            max_accumulator: 0.25,
        }
    }
}

/// 单帧内调度相位（单闭包顺序触发，避免双闭包叠加可变借用）。
#[derive(Clone, Copy, Debug)]
pub enum TickPhase {
    /// 固定子步积分。
    Fixed {
        /// 子步时长（秒）。
        dt: f64,
    },
    /// 渲染插值剩余进度 $\alpha\in[0,1]$。
    Variable {
        /// 插值系数。
        alpha: f64,
    },
}

/// 半固定 timestep 调度（Gaffer on Games 经典模型简化版）。
#[derive(Clone, Debug)]
pub struct Scheduler {
    cfg: SchedulerConfig,
    accumulator: f64,
}

impl Scheduler {
    /// 新建调度器。
    #[must_use]
    pub fn new(cfg: SchedulerConfig) -> Self {
        Self {
            cfg,
            accumulator: 0.0,
        }
    }

    /// 重置累积器（场景切换 / Seek）。
    pub fn reset_clock(&mut self) {
        self.accumulator = 0.0;
    }

    /// 推送真实帧时间 `dt`，按顺序触发若干 `TickPhase::Fixed` 与一次 `TickPhase::Variable`。
    pub fn dispatch_phases<F>(&mut self, dt: f64, mut on_phase: F) -> Result<(), EngineError>
    where
        F: FnMut(TickPhase) -> Result<(), EngineError>,
    {
        if !dt.is_finite() || dt < 0.0 {
            return Err(EngineError::Scheduler(format!(
                "non-finite or negative dt: {dt}"
            )));
        }

        self.accumulator += dt.min(self.cfg.max_accumulator);
        let fixed = self.cfg.fixed_dt;

        if fixed > 0.0 {
            while self.accumulator >= fixed {
                on_phase(TickPhase::Fixed { dt: fixed })?;
                self.accumulator -= fixed;
            }
        }

        let alpha = if fixed > 0.0 {
            (self.accumulator / fixed).clamp(0.0, 1.0)
        } else {
            1.0
        };
        on_phase(TickPhase::Variable { alpha })?;
        Ok(())
    }
}
