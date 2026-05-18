import type { CoreEngine, EngineModule } from '@/core/CoreEngine';
import type { CameraProjection } from '@/math/worldProjection';
import { screenCssToWorld, worldToScreenCss } from '@/math/worldProjection';

import { readF64 } from '@/utils/bufferAccess';

export class InteractionEngine implements EngineModule {
  readonly id = 'interaction';

  constructor(
    private canvas: HTMLCanvasElement,
    private getProjection: () => CameraProjection,
  ) {}

  onAttach(core: CoreEngine): void {
    const hitRadius = 14;

    const nearestHandle = (px: number, py: number): number | null => {
      const state = core.getState();
      const proj = this.getProjection();
      const cf = state.curve.controlFlat;
      let best: { i: number; d2: number } | null = null;
      for (let i = 0; i < 4; i++) {
        const { x, y } = worldToScreenCss(
          readF64(cf, i * 2),
          readF64(cf, i * 2 + 1),
          proj,
          state.camera,
        );
        const dx = px - x;
        const dy = py - y;
        const d2 = dx * dx + dy * dy;
        if (!best || d2 < best.d2) best = { i, d2 };
      }
      if (best && best.d2 <= hitRadius * hitRadius) return best.i;
      return null;
    };

    const toLocal = (ev: PointerEvent): { x: number; y: number } => {
      const rect = this.canvas.getBoundingClientRect();
      return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    };

    this.canvas.addEventListener('pointermove', (ev) => {
      const { x, y } = toLocal(ev);
      const proj = this.getProjection();
      const state = core.getState();
      const world = screenCssToWorld(x, y, proj, state.camera);

      core.dispatch({ type: 'interaction/setPointerWorld', x: world.x, y: world.y });

      if (state.interaction.draggingControlIndex !== null) {
        const i = state.interaction.draggingControlIndex;
        core.dispatch({
          type: 'curve/setControlPoint',
          index: i,
          x: world.x,
          y: world.y,
        });
      } else {
        core.dispatch({ type: 'interaction/setHover', index: nearestHandle(x, y) });
      }
    });

    this.canvas.addEventListener('pointerdown', (ev) => {
      this.canvas.setPointerCapture(ev.pointerId);
      const { x, y } = toLocal(ev);
      const h = nearestHandle(x, y);
      if (h !== null) core.dispatch({ type: 'interaction/setDragging', index: h });
    });

    this.canvas.addEventListener('pointercancel', () => {
      core.dispatch({ type: 'interaction/setDragging', index: null });
    });

    this.canvas.addEventListener('pointerup', () => {
      core.dispatch({ type: 'interaction/setDragging', index: null });
    });

    this.canvas.addEventListener('pointerleave', () => {
      core.dispatch({ type: 'interaction/setHover', index: null });
      core.dispatch({ type: 'interaction/setPointerWorld', x: null, y: null });
    });
  }
}
