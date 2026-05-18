import type { KnowledgeNodeId } from '../../knowledge/graph/KnowledgeGraph.js';
import { SCENE_IDS } from '../../scripts/config.js';

export type LearningDemoLevel = 'L1' | 'L2' | 'L3';

export type LessonPart = 1 | 2 | 3;

export type SceneId = (typeof SCENE_IDS)[keyof typeof SCENE_IDS];

/** 与讲义分部对应的 UI 文案（LearningScene 同步引用）。 */
export const LEARNING_PART_LABELS: Record<LessonPart, string> = {
  1: '第一部分 · 直觉',
  2: '第二部分 · 公式与几何意义',
  3: '第三部分 · 空间曲线与 Frenet',
};

export interface LessonStep {
  readonly title: string;
  readonly body: string;
  readonly nodeIds: readonly KnowledgeNodeId[];
  readonly part?: LessonPart;
  readonly katexHint?: string;
  readonly deepDive?: string;
  readonly linkScene?: SceneId;
  readonly linkGraphFocus?: KnowledgeNodeId;
  readonly demo?: { readonly level: LearningDemoLevel; readonly presetId: string };
}

/**
 * 与滚动叙事对齐的分步讲解（DOM 层文本源）。
 */
export class InteractiveLesson {
  private idx = 0;
  readonly steps: readonly LessonStep[];
  private readonly nodeToSteps = new Map<string, number[]>();

  constructor(steps: readonly LessonStep[]) {
    this.steps = steps;
    for (let i = 0; i < steps.length; i++) {
      for (const nid of steps[i]!.nodeIds) {
        const arr = this.nodeToSteps.get(nid);
        if (arr) arr.push(i);
        else this.nodeToSteps.set(nid, [i]);
      }
    }
  }

  /** 《曲率与微分几何入门》讲义蒸馏轨道：三部 × 三节，共九步。 */
  static curvatureTrack(): InteractiveLesson {
    return new InteractiveLesson([
      {
        part: 1,
        title: '曲率是什么：方向变化有多快',
        body:
          '直线与圆、s 形轨迹的差别，本质是「运动方向改变得快不快」。曲率刻画的不是高度或位移大小，而是方向矢量变化率——直觉上：转弯越急，曲率越大。',
        nodeIds: ['geometric-curve', 'parametric-curve'],
        deepDive:
          '直线曲率为 0：方向不变。圆圆越小转弯越急，曲率越大。道路设计、游戏角色路径、机器人轨迹都要约束曲率，避免突变与不自然折拐。',
        linkGraphFocus: 'geometric-curve',
      },
      {
        part: 1,
        title: '曲线的三种面孔 · 参数方程为核心',
        body:
          '曲线可用显式 y=f(x)、隐式 F(x,y)=0 或参数式 x=x(t), y=y(t)。后者真正描写「一个动点的轨迹」，后续曲率、Frenet 标架几乎都建立在参数观点上；圆的匀速圆周是最熟悉的样板。',
        nodeIds: ['parametric-curve', 'derivative'],
        katexHint: String.raw`\mathbf{r}(t)=(x(t),y(t)),\quad x=\cos t,\ y=\sin t`,
        deepDive:
          '参数不必表示物理时间，它只是沿曲线的旋钮。显式无法覆盖闭合曲线与自交等情况——因此在几何与分析里参数方程是默认工作台。',
        linkScene: SCENE_IDS.experiment,
        linkGraphFocus: 'parametric-curve',
        demo: { level: 'L2', presetId: 'param-vector-loop' },
      },
      {
        part: 1,
        title: '位置、速度与加速度',
        body:
          '位置 r(t) 给出点在何处；一阶导 r′(t) 是速度向量——指向瞬时前进方向；二阶导 r″(t) 描写速度如何变化。曲率关心的正是「速度方向怎样弯」，而不是位置本身怎样平移。',
        nodeIds: ['derivative', 'second-derivative'],
        katexHint: String.raw`\mathbf{r}'(t)=(x'(t),y'(t)),\quad \mathbf{r}''(t)=(x''(t),y''(t))`,
        deepDive:
          '圆 x=cos t, y=sin t 的一阶导给出切向；二阶导指向圆心——弯曲指向轨迹内侧。直线 r(t)=(t,2t) 的二阶导为 0，与「方向永不弯」一致。',
        linkGraphFocus: 'derivative',
      },
      {
        part: 2,
        title: '单位切向量与弧长参数',
        body:
          '把速度归一化只保留方向，得到单位切向量 T。几何上真实的「沿曲线走多远」用弧长 s 计量；对 s 求导去除人为快慢，定义 κ = ‖dT/ds‖——单位弧长上方向改变了多少。',
        nodeIds: ['curvature-definition', 'second-derivative'],
        katexHint: String.raw`\mathbf{T}=\frac{\mathbf{r}'}{|\mathbf{r}'|},\quad \kappa=\left\|\frac{d\mathbf{T}}{ds}\right\|`,
        deepDive:
          '若仍用任意参数 t，可通过平面公式 κ = |x′y″ − y′x″| / (x′² + y′²)^(3/2) 计算，分母正是在消除「走得快慢」对观察的影响。',
        linkGraphFocus: 'curvature-definition',
        demo: { level: 'L2', presetId: 'curvature-normal-loop' },
      },
      {
        part: 2,
        title: '圆的曲率、曲率半径与参数公式',
        body:
          '半径为 R 的圆处处 κ = 1/R；曲率半径 ρ = 1/κ 可看成「当下弯曲程度对应的密切圆半径」。一般平面参数曲线可把分子 |x′y″ − y′x″| 理解为方向扭转强度，分母为速率立方。',
        nodeIds: ['curvature-definition', 'radius-of-curvature', 'second-derivative'],
        katexHint: String.raw`\kappa=\frac{1}{R},\ \rho=\frac{1}{\kappa},\quad \kappa=\frac{|x'y''-y'x''|}{(x'^2+y'^2)^{3/2}}`,
        deepDive:
          '分子刻画「方向改变程度」，分母消除参数快慢；在实验区离散采样时，热力峰值对应 κ 大的几何尖拐。',
        linkScene: SCENE_IDS.experiment,
        linkGraphFocus: 'radius-of-curvature',
        demo: { level: 'L2', presetId: 'circle-kappa-reciprocal' },
      },
      {
        part: 2,
        title: '法向量、Frenet 雏形与 Bézier',
        body:
          '弧长参数下 dT/ds = κN：切向变化必沿法向 N，指向弯曲内侧。T 与 N（以及稍后三维里的副法向 B）构成随曲线移动的局部坐标架。Bézier 则在工程里用控制点「柔性地」拉扯曲线，追求曲率与法向连续以获得顺滑路径。',
        nodeIds: ['frenet-frame', 'bezier'],
        katexHint: String.raw`\frac{d\mathbf{T}}{ds}=\kappa \mathbf{N},\quad \mathbf{B}=\mathbf{T}\times\mathbf{N}\ (\mathbb{R}^3)`,
        deepDive:
          '字体轮廓、动画插值、CAD 中的钢笔工具——本质是分段代数曲线及其平滑拼接；与本应用的实验区 Bézier 控制一脉相承。',
        linkScene: SCENE_IDS.experiment,
        linkGraphFocus: 'bezier',
      },
      {
        part: 3,
        title: '平面不够用时：空间曲线与挠率',
        body:
          '三维轨迹不仅会「弯」，还可能离开单一平面而「扭」。螺旋线同时转弯与爬升即为一例。挠率 τ 描写副法向 B 沿曲线的变化——平面曲线 B 固定，故 τ=0；真正的空间几何同时需要 κ 与 τ。',
        nodeIds: ['space-curve', 'frenet-frame'],
        katexHint: String.raw`\mathbf{r}(t)=(x,y,z),\quad \tau=-\frac{d\mathbf{B}}{ds}\cdot\mathbf{N}`,
        deepDive:
          'DNA、过山车轨道、摄像机环绕飞行——凡脱离平面约束的运动，都要同时考虑弯曲与扭转。',
        linkGraphFocus: 'space-curve',
      },
      {
        part: 3,
        title: 'Frenet 标架与 Frenet–Serret 公式',
        body:
          '把曲线看成一架沿轨迹飞行的小飞机：T 朝前、N 指转弯方向、B=T×N 给出剩余自由度。曲率是 T 的旋转速率；挠率是 B 的变化在法向上的投影。三条 F–S 方程把整个标架的演化写成 κ、τ 的组合。',
        nodeIds: ['frenet-frame', 'space-curve'],
        katexHint: String.raw`\frac{d\mathbf{T}}{ds}=\kappa\mathbf{N},\ \frac{d\mathbf{N}}{ds}=-\kappa\mathbf{T}+\tau\mathbf{B},\ \frac{d\mathbf{B}}{ds}=-\tau\mathbf{N}`,
        deepDive:
          '现代意义的「曲线几何」可以理解为：带着一组正交标架沿弧长跑——这为曲面论与更一般的几何打下基础。',
        linkScene: SCENE_IDS.frenet,
        linkGraphFocus: 'frenet-frame',
      },
      {
        part: 3,
        title: '实验区联动：离散 κ 与曲率应用',
        body:
          '拖动 Bézier 控制点改写代数曲线，热力图给出离散采样的 κ 分布；这正是讲义里「几何直觉 → 数值检视 → 工程平滑」闭环。你可以在图谱中对照「曲率应用」节点梳理与其它概念的衔接。',
        nodeIds: ['curvature-application', 'bezier'],
        deepDive:
          '建议：先在高 κ 区域放大观察热力峰值，再微调控制点感受 κ 场的演化；亦可尝试本节推荐的圆参数演示载入离散模式。',
        linkScene: SCENE_IDS.experiment,
        linkGraphFocus: 'curvature-application',
        demo: { level: 'L3', presetId: 'demo-circle-parametric' },
      },
    ]);
  }

  /** 某知识点出现在哪些小节（序号从 0 起）。 */
  stepIndicesForNode(id: string): readonly number[] {
    const xs = this.nodeToSteps.get(id);
    return xs ? [...xs] : [];
  }

  jumpToStep(i: number): void {
    if (i >= 0 && i < this.steps.length) this.idx = i;
  }

  currentStepIndex(): number {
    return this.idx;
  }

  current(): LessonStep | null {
    return this.steps[this.idx] ?? null;
  }

  advance(): boolean {
    if (this.idx + 1 >= this.steps.length) return false;
    this.idx++;
    return true;
  }

  reset(): void {
    this.idx = 0;
  }

  progress01(): number {
    return this.steps.length <= 1 ? 1 : this.idx / (this.steps.length - 1);
  }
}
