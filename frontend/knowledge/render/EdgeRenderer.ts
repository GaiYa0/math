import type { KnowledgeEdge } from '../graph/KnowledgeEdge.js';
import type { KnowledgeNode } from '../graph/KnowledgeNode.js';
import type { GraphCamera } from './GraphCamera.js';

/**
 * 边批量绘制：渐变流动相位（方向感），高性能线段。
 */
export class EdgeRenderer {
  renderEdges(
    ctx: CanvasRenderingContext2D,
    nodes: readonly KnowledgeNode[],
    edges: readonly KnowledgeEdge[],
    camera: GraphCamera,
    cssW: number,
    cssH: number,
    globalTime: number,
    cullMinX: number,
    cullMinY: number,
    cullMaxX: number,
    cullMaxY: number,
  ): void {
    const idx = new Map(nodes.map((n, i) => [n.id, i] as const));

    for (const e of edges) {
      const ia = idx.get(e.fromId);
      const ib = idx.get(e.toId);
      if (ia === undefined || ib === undefined) continue;
      const a = nodes[ia]!;
      const b = nodes[ib]!;
      const ax = a.position.x;
      const ay = a.position.y;
      const bx = b.position.x;
      const by = b.position.y;
      if (
        Math.max(ax, bx) < cullMinX ||
        Math.min(ax, bx) > cullMaxX ||
        Math.max(ay, by) < cullMinY ||
        Math.min(ay, by) > cullMaxY
      ) {
        continue;
      }

      const pa = camera.worldToScreen(ax, ay, cssW, cssH);
      const pb = camera.worldToScreen(bx, by, cssW, cssH);

      e.flowPhase = (e.flowPhase + globalTime * 0.015 * e.weight) % 1;

      const unlocked = a.unlockState && b.unlockState;
      ctx.globalAlpha = unlocked ? 0.42 : 0.14;
      ctx.lineWidth = (unlocked ? 1.45 : 0.9) + e.weight * 0.35;

      const lg = ctx.createLinearGradient(pa.x, pa.y, pb.x, pb.y);
      const u = e.flowPhase;
      lg.addColorStop((u + 0.7) % 1, 'rgba(90,160,255,0.05)');
      lg.addColorStop(u, unlocked ? 'rgba(140,220,255,0.92)' : 'rgba(100,140,180,0.35)');
      lg.addColorStop((u + 0.25) % 1, 'rgba(190,140,255,0.35)');

      ctx.strokeStyle = lg;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
