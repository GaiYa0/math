import type { CoreEngine, EngineModule } from '@/core/CoreEngine';

import type { ChapterKey } from '@/state/types';

interface GraphPayload {
  nodes: { id: string; label: string; chapter?: ChapterKey }[];
  edges: [string, string][];
}

export class KnowledgeGraphEngine implements EngineModule {
  readonly id = 'knowledge';

  onAttach(core: CoreEngine): void {
    const base = import.meta.env.BASE_URL ?? '/';
    const url = `${base}data/knowledge.graph.json`;

    fetch(url)
      .then((r) => r.json())
      .then((data: GraphPayload) => {
        core.dispatch({
          type: 'knowledge/load',
          payload: {
            nodes: data.nodes.map((n) => ({
              id: n.id,
              label: n.label,
              chapter: n.chapter,
            })),
            edges: data.edges,
          },
        });

        const mini = document.getElementById('mini-graph');
        if (!mini) return;
        mini.replaceChildren();
        for (const n of data.nodes) {
          const pill = document.createElement('button');
          pill.type = 'button';
          pill.className = 'node-pill';
          pill.textContent = n.label;
          pill.dataset.nodeId = n.id;
          pill.addEventListener('click', () => {
            core.dispatch({ type: 'knowledge/setCurrentNode', id: n.id });
            if (n.chapter) {
              const el = document.getElementById(`space-${n.chapter}`);
              el?.scrollIntoView({
                behavior: core.getState().ui.reducedMotion ? 'auto' : 'smooth',
              });
            }
          });
          mini.appendChild(pill);
        }
      })
      .catch(() => {
        const el = document.getElementById('knowledge-overlay');
        if (el) el.textContent = '离线加载知识图谱失败（检查网络或缓存）。';
      });

    core.subscribe(() => {
      const { nodes, currentNodeId } = core.getState().knowledge;
      const mini = document.getElementById('mini-graph');
      if (!mini) return;
      for (const pill of mini.querySelectorAll<HTMLElement>('.node-pill')) {
        pill.dataset.current = pill.dataset.nodeId === currentNodeId ? 'true' : 'false';
      }
      void nodes;
    });
  }
}
