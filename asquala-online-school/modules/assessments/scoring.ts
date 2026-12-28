export interface GradableQuestion {
  id: string;
  correctOptionId: string;
}

export interface QuizGradeResult {
  totalCount: number;
  correctCount: number;
  scorePercent: number;
  passed: boolean;
}

export function gradeQuiz(
  questions: GradableQuestion[],
  answers: Record<string, string>,
  passingScorePercent: number
): QuizGradeResult {
  const totalCount = questions.length;
  if (totalCount === 0) {
    return {
      totalCount: 0,
      correctCount: 0,
      scorePercent: 0,
      passed: false,
    };
  }

  let correctCount = 0;
  for (const question of questions) {
    if (answers[question.id] === question.correctOptionId) {
      correctCount += 1;
    }
  }

  const scorePercent = Math.round((correctCount / totalCount) * 100);
  return {
    totalCount,
    correctCount,
    scorePercent,
    passed: scorePercent >= passingScorePercent,
  };
}
