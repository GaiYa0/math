//! 编排内核：Engine / 状态树 / 调度器 / 生命周期。
#![warn(missing_docs)]

pub mod engine;
pub mod error;
pub mod lifecycle;
pub mod scheduler;
pub mod state;

pub use engine::{Engine, EngineContext, EngineModule};
pub use lifecycle::{LifecycleAction, LifecyclePhase};
pub use scheduler::{Scheduler, SchedulerConfig, TickPhase};
pub use state::GlobalState;
