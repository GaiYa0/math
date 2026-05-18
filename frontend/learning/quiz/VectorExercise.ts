export interface VectorMcq {
  readonly id: string;
  readonly prompt: string;
  readonly choices: readonly string[];
  readonly correctIndex: number;
}

/** T/N 关系练习（离散题目）。 */
export class VectorExercise {
  static randomOrthogonalCheck(): VectorMcq {
    const pool: readonly VectorMcq[] = [
      {
        id: 'vec-tn-dot',
        prompt: '光滑弧长参数曲线下，单位切向量 T 与单位法向量 N 的点积约为？',
        choices: ['1', '0', '-1', '‖r′‖'],
        correctIndex: 1,
      },
      {
        id: 'vec-tn-perp',
        prompt: 'Frenet 构造中 N 指向曲线弯曲内侧的一个常用前提是？',
        choices: ['⟨T,N⟩=1', '⟨T,N⟩=0', '‖T‖=0', 'κ=0'],
        correctIndex: 1,
      },
    ];
    return pool[Math.floor(Math.random() * pool.length)]!;
  }

  static dotScore(dotTN: number): number {
    return Math.max(0, 1 - Math.abs(dotTN) / 1.2);
  }
}
