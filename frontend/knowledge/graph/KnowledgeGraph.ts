import { createKnowledgeEdge, type KnowledgeEdge } from './KnowledgeEdge.js';
import { createKnowledgeNode, type KnowledgeNode } from './KnowledgeNode.js';

/** 课程图谱的稳定节点标识符（持久化键）。 */
export const KNOWLEDGE_NODE_IDS = [
  'parametric-curve',
  'derivative',
  'second-derivative',
  'curvature-definition',
  'radius-of-curvature',
  'geometric-curve',
  'bezier',
  'frenet-frame',
  'curvature-application',
  'space-curve',
] as const;

export type KnowledgeNodeId = (typeof KNOWLEDGE_NODE_IDS)[number];

/**
 * 容纳节点池与邻接索引 —— 无 Canvas/DOM。
 */
export class KnowledgeGraph {
  readonly nodes: KnowledgeNode[] = [];
  readonly edges: KnowledgeEdge[] = [];
  private readonly idIndex = new Map<string, number>();

  static createCourseGraph(): KnowledgeGraph {
    const g = new KnowledgeGraph();
    const defs: Omit<
      Parameters<typeof createKnowledgeNode>[0],
      'position' | 'velocity' | 'unlockState' | 'progressState' | 'pulsePhase'
    >[] = [
      {
        id: 'parametric-curve',
        title: '参数曲线',
        category: 'curve',
        prerequisites: [],
      },
      {
        id: 'derivative',
        title: '导数与速度',
        category: 'differential',
        prerequisites: ['parametric-curve'],
      },
      {
        id: 'second-derivative',
        title: '二阶导数',
        category: 'differential',
        prerequisites: ['derivative'],
      },
      {
        id: 'curvature-definition',
        title: '曲率定义',
        category: 'foundation',
        prerequisites: ['derivative', 'second-derivative'],
      },
      {
        id: 'radius-of-curvature',
        title: '曲率半径',
        category: 'foundation',
        prerequisites: ['curvature-definition'],
      },
      {
        id: 'geometric-curve',
        title: '几何曲线',
        category: 'curve',
        prerequisites: ['parametric-curve'],
      },
      {
        id: 'bezier',
        title: '贝塞尔曲线',
        category: 'curve',
        prerequisites: ['geometric-curve'],
      },
      {
        id: 'frenet-frame',
        title: 'Frenet 标架',
        category: 'frame',
        prerequisites: ['curvature-definition'],
      },
      {
        id: 'curvature-application',
        title: '曲率应用',
        category: 'application',
        prerequisites: ['frenet-frame', 'bezier'],
      },
      {
        id: 'space-curve',
        title: '空间曲线',
        category: 'curve',
        prerequisites: ['radius-of-curvature', 'curvature-application'],
      },
    ];

    for (const d of defs) {
      const n = createKnowledgeNode(d);
      g.addNode(n);
    }

    for (const n of g.nodes) {
      for (const p of n.prerequisites) {
        g.edges.push(createKnowledgeEdge(p, n.id, 1 + n.prerequisites.length * 0.05, true));
      }
    }
    return g;
  }

  private addNode(n: KnowledgeNode): void {
    this.idIndex.set(n.id, this.nodes.length);
    this.nodes.push(n);
  }

  getNode(id: string): KnowledgeNode | undefined {
    const i = this.idIndex.get(id);
    return i === undefined ? undefined : this.nodes[i];
  }

  neighborsOut(id: string): KnowledgeEdge[] {
    return this.edges.filter((e) => e.fromId === id);
  }

  neighborsIn(id: string): KnowledgeEdge[] {
    return this.edges.filter((e) => e.toId === id);
  }
}
