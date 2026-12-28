import * as React from "react";
import { and, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { lessonNotes } from "@/db/schema";
import { requireSession } from "@/modules/auth/guards";
import { getStudentCourseDetailBySlug } from "@/modules/queries/student";
import { LessonViewerClient } from "@/components/student/classroom/lesson-viewer-client";

export default async function StudentLessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;
  const session = await requireSession("/login");
  const data = await getStudentCourseDetailBySlug(session.user.id, slug);
  if (!data) notFound();
  if (!data.isEnrolled) redirect(`/student/explore/${slug}`);

  const flat = data.course.modules.flatMap((m) => m.lessons);
  const idx = flat.findIndex((l) => l.id === lessonId);
  if (idx === -1) notFound();

  const [noteRow] = await db
    .select()
    .from(lessonNotes)
    .where(
      and(
        eq(lessonNotes.userId, session.user.id),
        eq(lessonNotes.lessonId, lessonId)
      )
    )
    .limit(1);

  const nextUnpassedQuiz =
    data.courseQuizzes.find((q) => !q.passed) ?? null;

  return (
    <LessonViewerClient
      courseId={data.course.id}
      courseSlug={data.course.slug}
      courseTitle={data.course.title}
      thumbnailUrl={data.course.thumbnailUrl}
      lesson={flat[idx]}
      prevLesson={idx > 0 ? flat[idx - 1] : null}
      nextLesson={idx < flat.length - 1 ? flat[idx + 1] : null}
      initialCompleted={data.completedLessonIds.includes(lessonId)}
      initialNote={noteRow?.content ?? ""}
      totalLessonsCount={flat.length}
      initialCompletedCount={data.completedLessonIds.length}
      nextUnpassedQuiz={
        nextUnpassedQuiz
          ? { id: nextUnpassedQuiz.id, title: nextUnpassedQuiz.title }
          : null
      }
      certificateStatus={data.certificate?.status ?? null}
      certificateCode={data.certificate?.verificationCode ?? null}
      certificateReviewNote={data.certificate?.reviewNote ?? null}
    />
  );
}
