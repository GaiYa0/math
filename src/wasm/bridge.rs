//! 线程局部引擎句柄：合并多次 FFI 调用为「单次 borrow」调度。
#![warn(missing_docs)]

use std::cell::RefCell;

use crate::core::engine::Engine;
use crate::core::error::EngineError;

thread_local! {
    static ENGINE: RefCell<Option<Engine>> = RefCell::new(None);
}

/// 幂等启动：`bootstrap` + 线程局部单例。
pub fn ensure_engine_started() -> Result<(), EngineError> {
    ENGINE.with(|cell| {
        let mut slot = cell.borrow_mut();
        if slot.is_none() {
            let mut eng = Engine::new();
            eng.bootstrap()?;
            *slot = Some(eng);
        }
        Ok(())
    })
}

/// 可变借用引擎执行闭包。
pub fn with_engine_mut<R>(
    f: impl FnOnce(&mut Engine) -> Result<R, EngineError>,
) -> Result<R, EngineError> {
    ensure_engine_started()?;
    ENGINE.with(|cell| {
        let mut slot = cell.borrow_mut();
        let eng = slot
            .as_mut()
            .ok_or_else(|| EngineError::Lifecycle("engine slot empty".into()))?;
        f(eng)
    })
}
