export type FeedbackTone = 'success' | 'hint' | 'error' | 'neutral';

export interface FeedbackPayload {
  tone: FeedbackTone;
  title: string;
  detail: string;
}

/**
 * 将测验数值 / 几何误差转为可读叙事反馈（中文）。
 */
export class FeedbackEngine {
  static forQuiz(correct: boolean, explanation: string): FeedbackPayload {
    return correct
      ? { tone: 'success', title: '判定正确', detail: explanation }
      : { tone: 'error', title: '再试一次', detail: explanation };
  }

  static forCurvature(deltaKappa: number, target: number): FeedbackPayload {
    const err = Math.abs(deltaKappa);
    if (err < 0.04) {
      return {
        tone: 'success',
        title: '曲率对齐',
        detail: `与目标 κ≈${target.toFixed(3)} 足够接近（误差 ${err.toFixed(4)}）。`,
      };
    }
    if (err < 0.12) {
      return {
        tone: 'hint',
        title: '接近目标',
        detail: `当前偏差 ${err.toFixed(4)}，微调曲线弯曲部位或控制柄。`,
      };
    }
    return {
      tone: 'neutral',
      title: '继续探索',
      detail: `κ 与目标相距 ${err.toFixed(3)}；剧烈弯曲处 κ 更大。`,
    };
  }

  static forVectors(dotTN: number): FeedbackPayload {
    const ortho = Math.abs(dotTN);
    if (ortho < 0.08) {
      return {
        tone: 'success',
        title: '标架正交',
        detail: `⟨T,N⟩≈${dotTN.toFixed(4)} —— 切向与法向近乎垂直，符合 Frenet 构造。`,
      };
    }
    return {
      tone: 'hint',
      title: '尚未正交',
      detail: `⟨T,N⟩≈${dotTN.toFixed(3)}；在光滑曲线参数化下应接近 0。`,
    };
  }

  static neutral(msg: string): FeedbackPayload {
    return { tone: 'neutral', title: '提示', detail: msg };
  }
}
