export interface CurvatureTargetChallenge {
  readonly id: string;
  readonly prompt: string;
  readonly targetKappa: number;
  score(observedMeanKappa: number): number;
}

/** 将实验区 telemetry 的平均 κ 映射为得分。 */
export class CurvatureChallenge {
  static create(id: string, targetKappa: number): CurvatureTargetChallenge {
    return {
      id,
      prompt: `调整曲线使「平均曲率」接近 ${targetKappa.toFixed(3)}（实验区 HUD 可读估算）。`,
      targetKappa,
      score(observedMeanKappa: number): number {
        const err = Math.abs(observedMeanKappa - targetKappa);
        return Math.max(0, 1 - err / 0.38);
      },
    };
  }
}
