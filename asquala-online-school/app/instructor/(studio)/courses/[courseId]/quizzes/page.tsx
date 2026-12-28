import React from "react";
import { notFound } from "next/navigation";
import { requireRole } from "@/modules/auth/guards";
import { getInstructorCourseForEditor } from "@/modules/queries/instructor";

export default async function InstructorCourseQuizzesPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const data = await getInstructorCourseForEditor(
    session.user.id,
    courseId,
    session.user.role
  );
  if (!data) notFound();

  return (
    <div className="space-y-4">
      {data.quizRows.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-8 text-center text-xs text-muted-foreground">
          No quizzes attached to this course yet.
        </div>
      ) : (
        data.quizRows.map((quiz) => {
          const qs = data.questionRows.filter((q) => q.quizId === quiz.id);
          return (
            <div key={quiz.id} className="bg-card border border-border rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-foreground">{quiz.title}</h2>
                <span className="text-xs text-muted-foreground">
                  {qs.length} questions • {quiz.passingScorePercent}% passing • {quiz.durationMinutes}m
                </span>
              </div>
              <ol className="list-decimal pl-5 space-y-1.5 text-xs text-foreground/85">
                {qs.map((q) => (
                  <li key={q.id}>{q.questionText}</li>
                ))}
              </ol>
            </div>
          );
        })
      )}
    </div>
  );
}
