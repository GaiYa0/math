/**
 * 实验区叙事任务：引导观察 κ 热力与控制柄关系。
 */
export class ExperimentTask {
  static readonly CURVATURE_LAB_ID = 'experiment-curvature-lab';

  static prompts(): readonly string[] {
    return [
      '拖拽 Bézier 控制点：观察 κ 热力如何在拐点聚集。',
      '让曲线近乎直线：验证 κ 趋于 0 的几何直觉。',
      '比较相邻控制柄对称布置时的 κ 对称性。',
    ];
  }

  static checklistProgress(meanKappa: number): number {
    const targets = [0.08, 0.35, 0.9];
    let done = 0;
    for (const t of targets) {
      if (meanKappa >= t * 0.85) done++;
    }
    return done / targets.length;
  }
}
