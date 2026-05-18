import type { AppState } from '@/state/types';

export function paintBackground(ctx: CanvasRenderingContext2D, state: AppState): void {
  const w = ctx.canvas.clientWidth || ctx.canvas.width;
  const h = ctx.canvas.clientHeight || ctx.canvas.height;
  const g = ctx.createLinearGradient(0, 0, w, h);
  const t = state.animation.globalTime * 0.03;
  const scroll =
    state.animation.scrollProgressBySection[state.navigation.scrollAnchorId ?? ''] ?? 0;
  const hueShift = (scroll + t) % 1;
  g.addColorStop(0, `hsl(${220 + hueShift * 40}, 35%, 8%)`);
  g.addColorStop(1, `hsl(${260 + hueShift * 30}, 28%, 12%)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (!state.ui.reducedMotion) {
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = '#6eb5ff';
    ctx.lineWidth = 1;
    const grid = 48;
    const off = (state.animation.chapterTime * 20) % grid;
    for (let x = off; x < w; x += grid) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = off; y < h; y += grid) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
