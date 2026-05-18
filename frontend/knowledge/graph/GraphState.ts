import type { KnowledgeEdge } from './KnowledgeEdge.js';
import type { KnowledgeNode } from './KnowledgeNode.js';

/**
 * 图谱交互/runtime：选中、Hover、框选缓存（纯数据，无 DOM）。
 */
export class GraphState {
  hoverNodeId: string | null = null;
  activeNodeId: string | null = null;
  /** 学习幕等写入的一次性图谱锚点（进入图谱幕后被消费）。 */
  pendingFocusNodeId: string | null = null;
  /** 上次指针世界坐标（图谱坐标系）。 */
  pointerWorld = { x: 0, y: 0 };
  draggingCanvas = false;
  /** 增量布局代数（检测是否需要重新冷却）。 */
  layoutGeneration = 0;

  pickNodeAt(nodes: readonly KnowledgeNode[], wx: number, wy: number, hitR: number): string | null {
    let best: string | null = null;
    let bestD = hitR * hitR;
    for (const n of nodes) {
      const dx = n.position.x - wx;
      const dy = n.position.y - wy;
      const d2 = dx * dx + dy * dy;
      if (d2 <= bestD) {
        bestD = d2;
        best = n.id;
      }
    }
    return best;
  }

  /** 节点可见性裁剪（性能）：基于轴对齐包围盒快速剔除。 */
  visibleNodeIndices(
    nodes: readonly KnowledgeNode[],
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    margin: number,
  ): number[] {
    const out: number[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i]!.position;
      if (p.x >= minX - margin && p.x <= maxX + margin && p.y >= minY - margin && p.y <= maxY + margin) {
        out.push(i);
      }
    }
    return out;
  }

  edgeVisible(a: KnowledgeNode, b: KnowledgeNode, minX: number, minY: number, maxX: number, maxY: number): boolean {
    const ax = a.position.x;
    const ay = a.position.y;
    const bx = b.position.x;
    const by = b.position.y;
    const loX = Math.min(ax, bx);
    const hiX = Math.max(ax, bx);
    const loY = Math.min(ay, by);
    const hiY = Math.max(ay, by);
    return hiX >= minX && loX <= maxX && hiY >= minY && loY <= maxY;
  }
}
