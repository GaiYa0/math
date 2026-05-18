import type { ProgressTracker } from '../path/ProgressTracker.js';
import type { QuizEngine, QuizResult } from '../quiz/QuizEngine.js';
import { CurveQuiz } from '../quiz/CurveQuiz.js';
import { CurvatureChallenge } from '../quiz/CurvatureChallenge.js';
import { VectorExercise } from '../quiz/VectorExercise.js';

export interface ChallengeRound {
  id: string;
  prompt: string;
  choices?: readonly string[];
  evalChoice?: (i: number) => boolean;
  evalNumeric?: (v: number) => boolean;
}

/**
 * 分层挑战：组合题库策略（轻量游戏化）。
 */
export class ChallengeSystem {
  constructor(
    private readonly quiz: QuizEngine,
    private readonly progress: ProgressTracker,
  ) {}

  buildRound(tier: number): ChallengeRound {
    const t = Math.max(1, Math.min(5, tier));
    if (t <= 2) {
      const q = CurveQuiz.pickMontage((this.progress.challengeTier + t) % 3);
      return {
        id: q.id,
        prompt: q.prompt,
        choices: q.choices,
        evalChoice: q.answerIndex !== undefined ? (i: number) => i === q.answerIndex : undefined,
      };
    }
    if (t <= 4) {
      const ch = CurvatureChallenge.create(`κ-target-${t}`, 0.35 + t * 0.06);
      return {
        id: ch.id,
        prompt: ch.prompt,
        evalNumeric: (v: number) => ch.score(v) >= 0.75,
      };
    }
    const vx = VectorExercise.randomOrthogonalCheck();
    return {
      id: vx.id,
      prompt: vx.prompt,
      choices: vx.choices,
      evalChoice: (i: number) => vx.correctIndex === i,
    };
  }

  submit(round: ChallengeRound, payload: { choice?: number; numeric?: number }): QuizResult {
    if (round.evalChoice && payload.choice !== undefined) {
      const ok = round.evalChoice(payload.choice);
      const res = this.quiz.record(round.id, ok ? 1 : 0);
      return res;
    }
    if (round.evalNumeric && payload.numeric !== undefined) {
      const ok = round.evalNumeric(payload.numeric);
      return this.quiz.record(round.id, ok ? 1 : 0);
    }
    return this.quiz.record(round.id, 0);
  }
}
