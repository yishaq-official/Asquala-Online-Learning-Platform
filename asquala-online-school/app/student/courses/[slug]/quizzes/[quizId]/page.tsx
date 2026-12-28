import * as React from "react";
import { notFound } from "next/navigation";
import { requireSession } from "@/modules/auth/guards";
import { getStudentQuizById } from "@/modules/queries/student";
import { QuizRunnerClient } from "@/components/student/quiz/quiz-runner-client";

export default async function StudentQuizPage({
  params,
}: {
  params: Promise<{ slug: string; quizId: string }>;
}) {
  const { slug, quizId } = await params;
  const session = await requireSession("/login");
  const quiz = await getStudentQuizById(quizId, session.user.id, session.user.role);
  if (!quiz || quiz.courseSlug !== slug) notFound();

  return <QuizRunnerClient quiz={quiz} courseSlug={slug} />;
}
