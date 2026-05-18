import type { AppState } from '@/state/types';

export interface CameraProjection {
  cssWidth: number;
  cssHeight: number;
  dpr: number;
}

/** sx,sy in canvas CSS pixels (relative to canvas top-left). */
export function screenCssToWorld(
  sxCss: number,
  syCss: number,
  proj: CameraProjection,
  camera: AppState['camera'],
): { x: number; y: number } {
  const cx = proj.cssWidth * 0.5;
  const cy = proj.cssHeight * 0.5;
  const zoom = camera.zoom || 1;
  return {
    x: (sxCss - cx) / zoom + camera.panX,
    y: (syCss - cy) / zoom + camera.panY,
  };
}

export function worldToScreenCss(
  wx: number,
  wy: number,
  proj: CameraProjection,
  camera: AppState['camera'],
): { x: number; y: number } {
  const cx = proj.cssWidth * 0.5;
  const cy = proj.cssHeight * 0.5;
  const zoom = camera.zoom || 1;
  return {
    x: cx + zoom * (wx - camera.panX),
    y: cy + zoom * (wy - camera.panY),
  };
}
