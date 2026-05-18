import type { ProgressTracker } from '../path/ProgressTracker.js';

export interface QuizResult {
  score01: number;
  passed: boolean;
}

/**
 * 统一测验记分入口（写入 ProgressTracker）。
 */
export class QuizEngine {
  constructor(private readonly progress: ProgressTracker) {}

  record(quizId: string, score01: number): QuizResult {
    const s = Math.min(1, Math.max(0, score01));
    this.progress.recordQuiz(quizId, s);
    return { score01: s, passed: s >= 0.72 };
  }
}
