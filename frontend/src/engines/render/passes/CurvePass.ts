import type { AppState } from '@/state/types';
import { FLOATS_PER_SAMPLE } from '@/constants/mathLayout';
import { readF32, readF64 } from '@/utils/bufferAccess';

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** Curvature magnitude mapped to hue [blue .. orange]. */
function curvatureColor(k: number): string {
  const nk = clamp01(k * 800);
  const h = 210 + nk * 120;
  return `hsl(${h}, 85%, ${55 + nk * 15}%)`;
}

export function paintCurveAndFrenet(ctx: CanvasRenderingContext2D, state: AppState): void {
  const packed = state.mathResults.packed;
  const w = ctx.canvas.clientWidth || ctx.canvas.width;
  const h = ctx.canvas.clientHeight || ctx.canvas.height;
  const cx = w * 0.5;
  const cy = h * 0.5;
  const zoom = state.camera.zoom;
  const { panX, panY } = state.camera;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(zoom, zoom);
  ctx.translate(-panX, -panY);

  /** Bézier control polygon */
  ctx.strokeStyle = 'rgba(110,181,255,0.35)';
  ctx.lineWidth = 1 / zoom;
  ctx.setLineDash([6 / zoom, 6 / zoom]);
  ctx.beginPath();
  const cf = state.curve.controlFlat;
  if (cf.length < 8) {
    ctx.restore();
    return;
  }
  ctx.moveTo(readF64(cf, 0), readF64(cf, 1));
  ctx.lineTo(readF64(cf, 2), readF64(cf, 3));
  ctx.lineTo(readF64(cf, 4), readF64(cf, 5));
  ctx.lineTo(readF64(cf, 6), readF64(cf, 7));
  ctx.stroke();
  ctx.setLineDash([]);

  if (!packed || packed.length < FLOATS_PER_SAMPLE * 2) {
    ctx.restore();
    return;
  }

  const samples = Math.floor(packed.length / FLOATS_PER_SAMPLE);

  ctx.lineWidth = 2.5 / zoom;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  for (let i = 0; i < samples - 1; i++) {
    const b0 = i * FLOATS_PER_SAMPLE;
    const b1 = (i + 1) * FLOATS_PER_SAMPLE;
    const k = (readF32(packed, b0 + 2) + readF32(packed, b1 + 2)) * 0.5;
    ctx.strokeStyle = curvatureColor(k);
    ctx.beginPath();
    ctx.moveTo(readF32(packed, b0), readF32(packed, b0 + 1));
    ctx.lineTo(readF32(packed, b1), readF32(packed, b1 + 1));
    ctx.stroke();
  }

  const showFrenet =
    state.navigation.currentChapter === 'frenet' ||
    state.navigation.currentChapter === 'analysis';

  if (showFrenet) {
    const idx = Math.round(state.interaction.sliderT * (samples - 1));
    const b = idx * FLOATS_PER_SAMPLE;
    const px = readF32(packed, b);
    const py = readF32(packed, b + 1);
    const tx = readF32(packed, b + 3);
    const ty = readF32(packed, b + 4);
    const nx = readF32(packed, b + 5);
    const ny = readF32(packed, b + 6);
    const len = 72;

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2 / zoom;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + tx * len, py + ty * len);
    ctx.stroke();

    ctx.strokeStyle = '#9dffcb';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + nx * len * 0.85, py + ny * len * 0.85);
    ctx.stroke();
  }

  ctx.restore();
}
