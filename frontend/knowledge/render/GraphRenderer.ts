import type { KnowledgeGraph } from '../graph/KnowledgeGraph.js';
import type { GraphState } from '../graph/GraphState.js';
import type { GraphLayout } from '../graph/GraphLayout.js';
import { GraphCamera } from './GraphCamera.js';
import { EdgeRenderer } from './EdgeRenderer.js';
import { NodeRenderer, type NodeDrawBatch } from './NodeRenderer.js';

/**
 * 协调布局 tick + 相机 + 批量绘制（节点池 indices 复用）。
 */
export class GraphRenderer {
  readonly camera = new GraphCamera();
  private readonly edgesR = new EdgeRenderer();
  private readonly nodesR = new NodeRenderer();
  private batch: NodeDrawBatch = { indices: [] };

  rebuildBatch(graph: KnowledgeGraph): void {
    this.batch = { indices: graph.nodes.map((_, i) => i) };
  }

  tickLayout(layout: GraphLayout, graph: KnowledgeGraph, dt: number, globalTime: number): void {
    layout.tickForce(graph.nodes, graph.edges, dt);
    layout.applyIdleDrift(graph.nodes, globalTime, 2.6, dt);
    for (const n of graph.nodes) {
      n.pulsePhase = (n.pulsePhase + dt * 0.08) % 1;
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    graph: KnowledgeGraph,
    state: GraphState,
    cssW: number,
    cssH: number,
    globalTime: number,
    dt: number,
  ): void {
    this.camera.frame(dt);

    const margin = 280 / this.camera.zoom;
    const minX = this.camera.cx - margin;
    const maxX = this.camera.cx + margin;
    const minY = this.camera.cy - margin;
    const maxY = this.camera.cy + margin;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    this.edgesR.renderEdges(
      ctx,
      graph.nodes,
      graph.edges,
      this.camera,
      cssW,
      cssH,
      globalTime,
      minX,
      minY,
      maxX,
      maxY,
    );

    const vis = state.visibleNodeIndices(graph.nodes, minX, minY, maxX, maxY, 40);
    const batch: NodeDrawBatch = vis.length ? { indices: vis } : this.batch;

    this.nodesR.renderBatch(
      ctx,
      graph.nodes,
      batch,
      this.camera,
      cssW,
      cssH,
      globalTime,
      state.hoverNodeId,
      state.activeNodeId,
    );
    ctx.restore();
  }
}
