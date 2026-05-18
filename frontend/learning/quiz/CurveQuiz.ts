export interface CurveMcq {
  readonly id: string;
  readonly prompt: string;
  readonly choices: readonly string[];
  readonly answerIndex: number;
}

/** 曲率直觉判断题（多项选择）。 */
export class CurveQuiz {
  static readonly bank: readonly CurveMcq[] = [
    {
      id: 'curve-kappa-increase',
      prompt: '若曲线在某段更尖锐弯折，曲率 κ 通常如何变化？',
      choices: ['减小', '增大', '保持不变', '与参数无关'],
      answerIndex: 1,
    },
    {
      id: 'curve-line-kappa',
      prompt: '直线段的曲率 κ 约为多少？',
      choices: ['∞', '1', '0', '取决于参数化'],
      answerIndex: 2,
    },
    {
      id: 'curve-osculating',
      prompt: '密切圆半径 R 与 κ 的关系（光滑点）？',
      choices: ['R = κ', 'R = κ²', 'R = 1/κ', '无关'],
      answerIndex: 2,
    },
  ];

  static pickMontage(seed: number): CurveMcq {
    const i = ((seed % CurveQuiz.bank.length) + CurveQuiz.bank.length) % CurveQuiz.bank.length;
    return CurveQuiz.bank[i]!;
  }
}
