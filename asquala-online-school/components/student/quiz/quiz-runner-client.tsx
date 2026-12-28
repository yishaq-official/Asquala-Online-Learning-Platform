"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { submitQuizAttempt } from "@/modules/learning/actions";
import type { StudentQuizDetail } from "@/types/student";

export function QuizRunnerClient({
  quiz,
  courseSlug,
}: {
  quiz: StudentQuizDetail;
  courseSlug: string;
}) {
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [result, setResult] = React.useState<{
    scorePercent: number;
    passed: boolean;
    correctCount: number;
    totalCount: number;
    review: {
      questionId: string;
      selectedOptionId: string | null;
      correctOptionId: string;
      explanation: string;
    }[];
  } | null>(null);
  const [startedAt] = React.useState(() => Date.now());

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const elapsed = Math.max(0, Math.round((Date.now() - startedAt) / 1000));
      const res = await submitQuizAttempt({
        quizId: quiz.id,
        answers,
        timeSpentSeconds: elapsed,
      });
      setResult(res);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        href={`/student/courses/${courseSlug}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to {quiz.courseTitle}</span>
      </Link>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">{quiz.title}</h1>
        <p className="text-xs text-muted-foreground">
          {quiz.questions.length} questions • Passing score: {quiz.passingScorePercentage}%
        </p>
      </div>

      {result && (
        <div
          className={`p-5 rounded-2xl border flex items-center gap-3 ${
            result.passed
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          {result.passed ? (
            <CheckCircle2 className="w-6 h-6 shrink-0" />
          ) : (
            <XCircle className="w-6 h-6 shrink-0" />
          )}
          <div className="text-sm">
            <strong className="block">
              {result.passed ? "Passed!" : "Keep practicing"} — {result.scorePercent}%
            </strong>
            <span className="text-xs">
              {result.correctCount} of {result.totalCount} correct
            </span>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {quiz.questions.map((q, idx) => {
          const review = result?.review.find((r) => r.questionId === q.id);
          return (
            <div key={q.id} className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <p className="text-sm font-bold text-foreground">
                {idx + 1}. {q.questionText}
              </p>
              <div className="space-y-2">
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt.id;
                  const isCorrect = review?.correctOptionId === opt.id;
                  const isWrongSelected = review && selected && !isCorrect;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                      }
                      className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm transition-colors cursor-pointer ${
                        isCorrect
                          ? "bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold"
                          : isWrongSelected
                            ? "bg-rose-50 border-rose-400 text-rose-950"
                            : selected
                              ? "bg-primary-light border-primary text-primary font-semibold"
                              : "bg-background border-border hover:bg-secondary/50 text-foreground"
                      }`}
                    >
                      {opt.text}
                    </button>
                  );
                })}
              </div>
              {review?.explanation && (
                <p className="text-xs text-muted-foreground bg-secondary/40 p-3 rounded-xl">
                  {review.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {!result ? (
        <Button
          type="button"
          variant="primary"
          size="md"
          isLoading={isSubmitting}
          onClick={handleSubmit}
          className="w-full"
        >
          Submit Answers
        </Button>
      ) : (
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href={`/student/courses/${courseSlug}`}
            className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary-hover transition-colors"
          >
            {result.passed
              ? "Return to Course & Request Certificate"
              : "Back to Course"}
          </Link>
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => {
              setAnswers({});
              setResult(null);
            }}
            className="sm:w-40"
          >
            Retake Quiz
          </Button>
        </div>
      )}
    </div>
  );
}
