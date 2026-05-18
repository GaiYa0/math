import type { KnowledgeEdge } from './KnowledgeEdge.js';
import type { KnowledgeNode } from './KnowledgeNode.js';

export type LayoutKind = 'force' | 'radial' | 'layered';

/**
 * 混合布局：径向种子 + 弱力导向稳定（每帧少量迭代，成本低）。
 */
export class GraphLayout {
  private kind: LayoutKind = 'force';

  setKind(k: LayoutKind): void {
    this.kind = k;
  }

  /** 根据拓扑分层确定层级（Kahn 拓扑排序 BFS）。 */
  layeredRanks(nodes: readonly KnowledgeNode[], edges: readonly KnowledgeEdge[]): Map<string, number> {
    const idSet = new Set(nodes.map((n) => n.id));
    const indeg = new Map<string, number>();
    const adj = new Map<string, string[]>();
    for (const n of nodes) {
      indeg.set(n.id, 0);
      adj.set(n.id, []);
    }
    for (const e of edges) {
      if (!idSet.has(e.fromId) || !idSet.has(e.toId)) continue;
      indeg.set(e.toId, (indeg.get(e.toId) ?? 0) + 1);
      adj.get(e.fromId)!.push(e.toId);
    }
    const q: string[] = [];
    for (const [id, d] of indeg) if (d === 0) q.push(id);
    const rank = new Map<string, number>();
    while (q.length) {
      const u = q.shift()!;
      const base = rank.get(u) ?? 0;
      for (const v of adj.get(u) ?? []) {
        rank.set(v, Math.max(rank.get(v) ?? 0, base + 1));
        indeg.set(v, (indeg.get(v) ?? 1) - 1);
        if (indeg.get(v) === 0) q.push(v);
      }
    }
    for (const n of nodes) if (!rank.has(n.id)) rank.set(n.id, 0);
    return rank;
  }

  /** 初始径向分布（层级 → 角向）。 */
  applyRadialSeed(nodes: KnowledgeNode[], edges: readonly KnowledgeEdge[], radius: number): void {
    const ranks = this.layeredRanks(nodes, edges);
    const maxR = Math.max(1, ...ranks.values());
    const buckets = new Map<number, KnowledgeNode[]>();
    for (const n of nodes) {
      const r = ranks.get(n.id) ?? 0;
      let arr = buckets.get(r);
      if (!arr) {
        arr = [];
        buckets.set(r, arr);
      }
      arr.push(n);
    }
    for (let r = 0; r <= maxR; r++) {
      const ring = buckets.get(r) ?? [];
      const rr = radius * (0.35 + (r / maxR) * 0.85);
      for (let i = 0; i < ring.length; i++) {
        const n = ring[i]!;
        const a = (i / Math.max(1, ring.length)) * Math.PI * 2 + r * 0.4;
        n.position.x = Math.cos(a) * rr;
        n.position.y = Math.sin(a) * rr;
        n.velocity.x = 0;
        n.velocity.y = 0;
      }
    }
  }

  /** 分层布局：水平 DAG（适合静态截图）。 */
  applyLayered(nodes: KnowledgeNode[], edges: readonly KnowledgeEdge[], spreadX: number, spreadY: number): void {
    const ranks = this.layeredRanks(nodes, edges);
    const maxR = Math.max(1, ...ranks.values());
    const buckets = new Map<number, KnowledgeNode[]>();
    for (const n of nodes) {
      const r = ranks.get(n.id) ?? 0;
      let arr = buckets.get(r);
      if (!arr) {
        arr = [];
        buckets.set(r, arr);
      }
      arr.push(n);
    }
    for (let r = 0; r <= maxR; r++) {
      const row = buckets.get(r) ?? [];
      const x = (r / maxR - 0.5) * spreadX * 2;
      for (let i = 0; i < row.length; i++) {
        const n = row[i]!;
        const y = (i / Math.max(1, row.length - 1) - 0.5) * spreadY;
        n.position.x = x;
        n.position.y = y;
        n.velocity.x = 0;
        n.velocity.y = 0;
      }
    }
  }

  /**
   * 力导向迭代：弹簧（边） + 斥力（全节点） —— O(n²) 小规模(n≤24)可接受。
   */
  tickForce(nodes: KnowledgeNode[], edges: readonly KnowledgeEdge[], dt: number): void {
    if (this.kind !== 'force') return;
    const damp = 0.92;
    const rep = 4200;
    const spring = 0.018;
    const ideal = 120;

    const fx = new Float64Array(nodes.length);
    const fy = new Float64Array(nodes.length);

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]!;
        const b = nodes[j]!;
        let dx = b.position.x - a.position.x;
        let dy = b.position.y - a.position.y;
        let d2 = dx * dx + dy * dy + 4;
        const d = Math.sqrt(d2);
        const f = rep / d2;
        dx /= d;
        dy /= d;
        fx[i] = (fx[i] ?? 0) - dx * f;
        fy[i] = (fy[i] ?? 0) - dy * f;
        fx[j] = (fx[j] ?? 0) + dx * f;
        fy[j] = (fy[j] ?? 0) + dy * f;
      }
    }

    for (const e of edges) {
      const ia = nodes.findIndex((n) => n.id === e.fromId);
      const ib = nodes.findIndex((n) => n.id === e.toId);
      if (ia < 0 || ib < 0) continue;
      const a = nodes[ia]!;
      const b = nodes[ib]!;
      let dx = b.position.x - a.position.x;
      let dy = b.position.y - a.position.y;
      const d = Math.max(8, Math.hypot(dx, dy));
      const rest = ideal * (0.85 + 0.08 * e.weight);
      const fac = (d - rest) * spring * e.weight;
      dx /= d;
      dy /= d;
      fx[ia] = (fx[ia] ?? 0) + dx * fac;
      fy[ia] = (fy[ia] ?? 0) + dy * fac;
      fx[ib] = (fx[ib] ?? 0) - dx * fac;
      fy[ib] = (fy[ib] ?? 0) - dy * fac;
    }

    const centerPull = 0.004;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i]!;
      const fxi = fx[i] ?? 0;
      const fyi = fy[i] ?? 0;
      fx[i] = fxi - n.position.x * centerPull;
      fy[i] = fyi - n.position.y * centerPull;
      const vx = (n.velocity.x + (fx[i] ?? 0) * dt) * damp;
      const vy = (n.velocity.y + (fy[i] ?? 0) * dt) * damp;
      n.velocity.x = vx;
      n.velocity.y = vy;
      n.position.x += vx * dt * 60;
      n.position.y += vy * dt * 60;
    }
  }

  /** 漂浮微扰（数学宇宙感）。 */
  applyIdleDrift(nodes: KnowledgeNode[], t: number, amp: number, dt: number): void {
    let i = 0;
    for (const n of nodes) {
      const phase = n.pulsePhase + i * 0.31;
      n.position.x += Math.sin(t * 0.7 + phase) * amp * dt;
      n.position.y += Math.cos(t * 0.63 + phase * 1.1) * amp * dt;
      i++;
    }
  }
}
