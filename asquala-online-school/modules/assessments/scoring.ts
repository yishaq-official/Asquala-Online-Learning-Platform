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

export interface QuizAttemptScore {
  quizId: string;
  scorePercent: number;
}

export interface CertificateGrade {
  gradePercent: number;
  withDistinction: boolean;
}

export function computeCertificateGrade(
  courseQuizIds: string[],
  attempts: QuizAttemptScore[]
): CertificateGrade {
  if (courseQuizIds.length === 0) {
    return { gradePercent: 100, withDistinction: true };
  }

  const bestByQuiz = new Map<string, number>();
  for (const attempt of attempts) {
    const prev = bestByQuiz.get(attempt.quizId);
    if (prev === undefined || attempt.scorePercent > prev) {
      bestByQuiz.set(attempt.quizId, attempt.scorePercent);
    }
  }

  const totalScore = courseQuizIds.reduce(
    (sum, quizId) => sum + (bestByQuiz.get(quizId) ?? 0),
    0
  );
  const gradePercent = Math.round(totalScore / courseQuizIds.length);

  return {
    gradePercent,
    withDistinction: gradePercent >= 90,
  };
}

export function stripQuizAnswers<
  T extends { correctOptionId?: unknown; explanation?: unknown }
>(questions: T[]): Omit<T, "correctOptionId" | "explanation">[] {
  return questions.map((question) => {
    const {
      correctOptionId: _correctOptionId,
      explanation: _explanation,
      ...publicFields
    } = question;
    void _correctOptionId;
    void _explanation;
    return publicFields;
  });
}
