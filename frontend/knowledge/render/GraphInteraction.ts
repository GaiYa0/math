import type { KnowledgeNode } from '../graph/KnowledgeNode.js';
import type { GraphState } from '../graph/GraphState.js';
import type { GraphCamera } from './GraphCamera.js';

/**
 * 图谱指针路由：命中测试 / 平移拖拽 / 滚轮缩放。
 */
export class GraphInteraction {
  private drag = false;
  private dragSx = 0;
  private dragSy = 0;
  private camCx0 = 0;
  private camCy0 = 0;

  attachCanvas(
    canvas: HTMLCanvasElement,
    state: GraphState,
    camera: GraphCamera,
    nodes: readonly KnowledgeNode[],
    cssW: () => number,
    cssH: () => number,
    onPick: (id: string | null) => void,
    reducedMotion: () => boolean,
  ): () => void {
    const toLocal = (ev: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const w = cssW();
      const h = cssH();
      const px = ((ev.clientX - r.left) / Math.max(1, r.width)) * w;
      const py = ((ev.clientY - r.top) / Math.max(1, r.height)) * h;
      return { px, py, w, h };
    };

    const down = (ev: PointerEvent) => {
      const { px, py, w, h } = toLocal(ev);
      const wpos = camera.screenToWorld(px, py, w, h);
      state.pointerWorld.x = wpos.x;
      state.pointerWorld.y = wpos.y;
      const hit = state.pickNodeAt(nodes, wpos.x, wpos.y, 22 / camera.zoom);
      if (hit) {
        onPick(hit);
        state.activeNodeId = hit;
      } else {
        this.drag = true;
        this.dragSx = px;
        this.dragSy = py;
        this.camCx0 = camera.targetCx;
        this.camCy0 = camera.targetCy;
        canvas.setPointerCapture(ev.pointerId);
        onPick(null);
        state.activeNodeId = null;
      }
    };

    const move = (ev: PointerEvent) => {
      const { px, py, w, h } = toLocal(ev);
      const wpos = camera.screenToWorld(px, py, w, h);
      state.pointerWorld.x = wpos.x;
      state.pointerWorld.y = wpos.y;

      if (this.drag) {
        const dx = px - this.dragSx;
        const dy = py - this.dragSy;
        camera.targetCx = this.camCx0 - dx / camera.zoom;
        camera.targetCy = this.camCy0 - dy / camera.zoom;
        state.hoverNodeId = null;
        return;
      }

      const hit = state.pickNodeAt(nodes, wpos.x, wpos.y, 26 / camera.zoom);
      state.hoverNodeId = hit;
    };

    const up = (ev: PointerEvent) => {
      this.drag = false;
      try {
        canvas.releasePointerCapture(ev.pointerId);
      } catch {
        /* noop */
      }
    };

    const wheel = (ev: WheelEvent) => {
      if (reducedMotion()) return;
      ev.preventDefault();
      const { px, py, w, h } = (() => {
        const r = canvas.getBoundingClientRect();
        const ww = cssW();
        const hh = cssH();
        const ppx = ((ev.clientX - r.left) / Math.max(1, r.width)) * ww;
        const ppy = ((ev.clientY - r.top) / Math.max(1, r.height)) * hh;
        return { px: ppx, py: ppy, w: ww, h: hh };
      })();
      const pivot = camera.screenToWorld(px, py, w, h);
      camera.wheelZoom(ev.deltaY, pivot.x, pivot.y, w, h);
    };

    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', wheel, { passive: false });

    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('wheel', wheel);
    };
  }
}
