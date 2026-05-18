import type { AppState } from '@/state/types';
import { worldToScreenCss } from '@/math/worldProjection';
import type { CameraProjection } from '@/math/worldProjection';
import { readF64 } from '@/utils/bufferAccess';

export function paintInteractionOverlay(
  ctx: CanvasRenderingContext2D,
  state: AppState,
  proj: CameraProjection,
): void {
  const w = ctx.canvas.clientWidth || ctx.canvas.width;
  const h = ctx.canvas.clientHeight || ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  const cf = state.curve.controlFlat;

  for (let i = 0; i < 4; i++) {
    const wx = readF64(cf, i * 2);
    const wy = readF64(cf, i * 2 + 1);
    const { x: sx, y: sy } = worldToScreenCss(wx, wy, proj, state.camera);

    const hover = state.interaction.hoverControlIndex === i;
    const drag = state.interaction.draggingControlIndex === i;
    ctx.beginPath();
    ctx.arc(sx, sy, drag ? 14 : hover ? 12 : 10, 0, Math.PI * 2);
    ctx.fillStyle = drag ? 'rgba(158,255,203,0.95)' : 'rgba(110,181,255,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#071018';
    ctx.font = `11px IBM Plex Sans, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i), sx, sy);
  }
}
