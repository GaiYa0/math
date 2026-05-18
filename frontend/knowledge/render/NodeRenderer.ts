import type { KnowledgeNode } from '../graph/KnowledgeNode.js';
import type { GraphCamera } from './GraphCamera.js';

export interface NodeDrawBatch {
  indices: readonly number[];
}

/**
 * 节点批量绘制（填充 + 轻羽化描边），避免每节点新建 Path 以外的 GC。
 */
export class NodeRenderer {
  renderBatch(
    ctx: CanvasRenderingContext2D,
    nodes: readonly KnowledgeNode[],
    batch: NodeDrawBatch,
    camera: GraphCamera,
    cssW: number,
    cssH: number,
    globalTime: number,
    hoverId: string | null,
    activeId: string | null,
  ): void {
    const rm =
      typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

    for (const idx of batch.indices) {
      const n = nodes[idx];
      if (!n) continue;
      const { x, y } = camera.worldToScreen(n.position.x, n.position.y, cssW, cssH);
      const baseR = n.unlockState ? 14 : 10;
      const pulse =
        !rm && (n.id === hoverId || n.id === activeId || n.progressState === 'mastered')
          ? 1 + Math.sin(globalTime * 3 + n.pulsePhase * 6) * 0.09
          : 1;
      const r = baseR * pulse;

      let fill = 'rgba(52,82,118,0.82)';
      let stroke = 'rgba(128,210,255,0.38)';
      if (!n.unlockState) {
        fill = 'rgba(38,52,72,0.62)';
        stroke = 'rgba(96,120,140,0.35)';
      } else if (n.progressState === 'mastered') {
        fill = 'rgba(62,112,156,0.92)';
        stroke = 'rgba(168,230,255,0.55)';
      } else if (n.progressState === 'in_progress') {
        fill = 'rgba(54,96,138,0.85)';
        stroke = 'rgba(148,216,255,0.48)';
      }

      ctx.beginPath();
      ctx.arc(x, y, r + (hoverId === n.id ? 4 : 0), 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.shadowColor = hoverId === n.id ? 'rgba(120,200,255,0.45)' : 'rgba(80,140,200,0.22)';
      ctx.shadowBlur = hoverId === n.id ? 28 : 12;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = stroke;
      ctx.lineWidth = n.id === activeId ? 2.2 : 1.35;
      ctx.stroke();

      ctx.fillStyle = 'rgba(228,240,255,0.94)';
      ctx.font = '600 11px IBM Plex Sans,system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(n.title, x, y + r + 16);
    }
  }
}
