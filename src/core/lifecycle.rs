//! Engine 生命周期状态机：`Created → Running ⇄ Paused → Destroyed`。
#![warn(missing_docs)]

use crate::core::error::EngineError;

/// 生命周期相位。
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LifecyclePhase {
    /// 已构造，尚未 `start`。
    Created,
    /// 正常推进。
    Running,
    /// 冻结数值积分（UI 仍可读取缓存）。
    Paused,
    /// 逻辑终结（缓存可回收）。
    Destroyed,
}

/// 外部意图。
#[derive(Clone, Copy, Debug)]
pub enum LifecycleAction {
    Start,
    Pause,
    Resume,
    Destroy,
}

/// 小型同步状态机（零分配）。
#[derive(Clone, Debug)]
pub struct LifecycleController {
    phase: LifecyclePhase,
}

impl Default for LifecycleController {
    fn default() -> Self {
        Self {
            phase: LifecyclePhase::Created,
        }
    }
}

impl LifecycleController {
    /// 当前相位。
    #[must_use]
    pub fn phase(&self) -> LifecyclePhase {
        self.phase
    }

    /// 应用迁移；非法组合返回 `EngineError`。
    pub fn apply(&mut self, action: LifecycleAction) -> Result<(), EngineError> {
        match (self.phase, action) {
            (LifecyclePhase::Created, LifecycleAction::Start) => {
                self.phase = LifecyclePhase::Running;
                Ok(())
            }
            (LifecyclePhase::Running, LifecycleAction::Pause) => {
                self.phase = LifecyclePhase::Paused;
                Ok(())
            }
            (LifecyclePhase::Paused, LifecycleAction::Resume) => {
                self.phase = LifecyclePhase::Running;
                Ok(())
            }
            (_, LifecycleAction::Destroy) => {
                self.phase = LifecyclePhase::Destroyed;
                Ok(())
            }
            (LifecyclePhase::Created, LifecycleAction::Pause)
            | (LifecyclePhase::Created, LifecycleAction::Resume) => Err(EngineError::Lifecycle(
                "cannot pause/resume before start".into(),
            )),
            (LifecyclePhase::Destroyed, _) => Err(EngineError::Lifecycle(
                "engine destroyed".into(),
            )),
            _ => Err(EngineError::Lifecycle(format!(
                "illegal transition {:?} + {:?}",
                self.phase, action
            ))),
        }
    }
}
