//! **Engine**：生命周期 + 调度 + 可插拔模块；业务算法留在 `math` / `utils`，此处只做编排。
#![warn(missing_docs)]

use crate::core::error::EngineError;
use crate::core::lifecycle::{LifecycleAction, LifecycleController, LifecyclePhase};
use crate::core::scheduler::{Scheduler, SchedulerConfig, TickPhase};
use crate::core::state::GlobalState;
use crate::utils::cache::CurveComputeCache;

/// 每个 tick 可见的可变上下文（单向数据流：`state` 权威，`cache` 派生）。
pub struct EngineContext<'a> {
    /// 全局状态树。
    pub state: &'a mut GlobalState,
    /// 曲率 / Frenet 派生缓存。
    pub cache: &'a mut CurveComputeCache,
}

/// 可插拔子系统（渲染后端 / 物理 / 教学脚本等）。
pub trait EngineModule {
    /// `Engine::bootstrap` 阶段调用一次。
    fn init(&mut self, ctx: &mut EngineContext<'_>) -> Result<(), EngineError>;
    /// 固定子步（数值稳定性）。
    fn update(&mut self, ctx: &mut EngineContext<'_>, dt: f64) -> Result<(), EngineError>;
    /// 插值相位（展示层）。
    fn render(&mut self, ctx: &mut EngineContext<'_>, alpha: f64) -> Result<(), EngineError>;
}

/// 将采样曲率峰值写回状态树（供 UI / 调试 overlay）。
#[derive(Debug, Default)]
pub struct CurvaturePeakModule;

impl EngineModule for CurvaturePeakModule {
    fn init(&mut self, _ctx: &mut EngineContext<'_>) -> Result<(), EngineError> {
        Ok(())
    }

    fn update(&mut self, ctx: &mut EngineContext<'_>, _dt: f64) -> Result<(), EngineError> {
        let peak = ctx.cache.kappa.iter().copied().fold(0.0, f64::max);
        ctx.state.curvature.last_peak_kappa = peak;
        Ok(())
    }

    fn render(&mut self, _ctx: &mut EngineContext<'_>, _alpha: f64) -> Result<(), EngineError> {
        Ok(())
    }
}

/// 运行时编排器。
pub struct Engine {
    /// 全局状态。
    pub state: GlobalState,
    scheduler: Scheduler,
    lifecycle: LifecycleController,
    modules: Vec<Box<dyn EngineModule>>,
    /// 曲线派生缓存。
    pub cache: CurveComputeCache,
}

impl Default for Engine {
    fn default() -> Self {
        Self::new()
    }
}

impl Engine {
    /// 构造默认引擎（含内置曲率摘要模块）。
    #[must_use]
    pub fn new() -> Self {
        Self {
            state: GlobalState::default(),
            scheduler: Scheduler::new(SchedulerConfig::default()),
            lifecycle: LifecycleController::default(),
            modules: vec![Box::new(CurvaturePeakModule::default())],
            cache: CurveComputeCache::new(),
        }
    }

    /// 注册额外模块（须在 `bootstrap` 之前调用以保证 `init` 顺序）。
    pub fn register_module(&mut self, module: Box<dyn EngineModule>) {
        self.modules.push(module);
    }

    /// 生命周期状态机句柄。
    #[must_use]
    pub fn lifecycle(&self) -> &LifecycleController {
        &self.lifecycle
    }

    /// 可变生命周期句柄（暂停 / 销毁）。
    pub fn lifecycle_mut(&mut self) -> &mut LifecycleController {
        &mut self.lifecycle
    }

    /// `Created → Running` 并初始化模块。
    pub fn bootstrap(&mut self) -> Result<(), EngineError> {
        if self.lifecycle.phase() == LifecyclePhase::Created {
            self.lifecycle.apply(LifecycleAction::Start)?;
        }
        self.run_module_init()
    }

    fn run_module_init(&mut self) -> Result<(), EngineError> {
        let Self {
            ref mut state,
            ref mut cache,
            ref mut modules,
            ..
        } = self;
        let mut ctx = EngineContext { state, cache };
        for m in modules.iter_mut() {
            m.init(&mut ctx)?;
        }
        Ok(())
    }

    /// 单帧推进：`fixed` 子步更新数学缓存，`variable` 相位用于渲染插值。
    pub fn frame(&mut self, dt: f64) -> Result<(), EngineError> {
        if self.lifecycle.phase() != LifecyclePhase::Running {
            return Ok(());
        }

        let Self {
            ref mut scheduler,
            ref mut state,
            ref mut cache,
            ref mut modules,
            ..
        } = self;

        scheduler.dispatch_phases(dt, |phase| match phase {
            TickPhase::Fixed { dt } => {
                cache.sync_from_curve(&state.curve)?;
                let mut ctx = EngineContext { state, cache };
                for m in modules.iter_mut() {
                    m.update(&mut ctx, dt)?;
                }
                Ok(())
            }
            TickPhase::Variable { alpha } => {
                let mut ctx = EngineContext { state, cache };
                for m in modules.iter_mut() {
                    m.render(&mut ctx, alpha)?;
                }
                Ok(())
            }
        })
    }
}
