import * as React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Award, CheckCircle2, ClipboardCheck, PlayCircle, FileText, HelpCircle, Megaphone } from "lucide-react";
import { requireSession } from "@/modules/auth/guards";
import { getStudentCourseDetailBySlug } from "@/modules/queries/student";
import { RequestCertificateButton } from "@/components/student/course-hub/request-certificate-button";

export default async function StudentCourseHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await requireSession("/login");
  const data = await getStudentCourseDetailBySlug(session.user.id, slug);
  if (!data) notFound();
  if (!data.isEnrolled) redirect(`/student/explore/${slug}`);

  const { course, announcements, completedLessonIds, courseQuizzes, certificate } = data;
  const completedSet = new Set(completedLessonIds);
  const allLessons = course.modules.flatMap((m) => m.lessons);
  const progressPct =
    allLessons.length > 0
      ? Math.round((completedLessonIds.length / allLessons.length) * 100)
      : 0;
  const allDone =
    allLessons.length > 0 && completedLessonIds.length >= allLessons.length;
  const nextLesson = allLessons.find((l) => !completedSet.has(l.id)) ?? allLessons[0];
  const nextUnpassedQuiz = courseQuizzes.find((q) => !q.passed) ?? null;

  return (
    <div className="space-y-6 sm:space-y-8">
      <Link
        href="/student/courses"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to My Courses</span>
      </Link>

      <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="text-xs font-semibold text-primary">{course.category}</span>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            {course.title}
          </h1>
          <p className="text-xs text-muted-foreground">
            Instructor: <strong className="text-foreground">{course.instructor.name}</strong> •{" "}
            {completedLessonIds.length}/{allLessons.length} lessons completed ({progressPct}%)
          </p>
          <div className="h-2 w-full max-w-md rounded-full bg-secondary overflow-hidden pt-0">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
        {nextLesson && (
          <Link
            href={
              nextLesson.type === "quiz" && nextLesson.quizId
                ? `/student/courses/${course.slug}/quizzes/${nextLesson.quizId}`
                : `/student/courses/${course.slug}/lessons/${nextLesson.id}`
            }
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary-hover transition-colors whitespace-nowrap"
          >
            <PlayCircle className="w-4 h-4" />
            <span>{progressPct === 0 ? "Start Learning" : "Continue Learning"}</span>
          </Link>
        )}
      </div>

      {/* Course Completion & Certificate Panel */}
      {(allDone || certificate || courseQuizzes.length > 0) && (
        <div className="bg-card border border-border rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <Award className="w-4 h-4 text-primary" />
              <span>
                {certificate?.status === "issued"
                  ? "Certificate Issued"
                  : certificate?.status === "pending_approval"
                    ? "Certificate Pending Instructor Approval"
                    : allDone
                      ? "All Lessons Completed!"
                      : "Course Completion & Certificate"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {certificate?.status === "issued"
                ? `Your instructor approved your certificate (Grade: ${certificate.gradePercent}%).`
                : certificate?.status === "pending_approval"
                  ? "Your instructor has been notified and will review your completion to issue the certificate."
                  : allDone && nextUnpassedQuiz
                    ? `Complete the assessment "${nextUnpassedQuiz.title}" before requesting your certificate.`
                    : allDone
                      ? "Submit your completion for instructor approval to receive your verified certificate."
                      : `Complete all ${allLessons.length} lessons (${completedLessonIds.length}/${allLessons.length} done) to request instructor certificate approval.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {nextUnpassedQuiz && (
              <Link
                href={`/student/courses/${course.slug}/quizzes/${nextUnpassedQuiz.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-primary/30 bg-primary-light text-primary text-xs font-bold hover:bg-primary/15 transition-colors"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Take Quiz: {nextUnpassedQuiz.title}</span>
              </Link>
            )}
            <RequestCertificateButton
              courseId={course.id}
              initialStatus={certificate?.status ?? null}
              verificationCode={certificate?.verificationCode ?? null}
              reviewNote={certificate?.reviewNote ?? null}
              disabled={!allDone}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-base font-bold text-foreground">Syllabus</h2>
          {course.modules.map((mod) => (
            <div key={mod.id} className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 bg-secondary/40 text-sm font-bold text-foreground">
                {mod.title}
              </div>
              <div className="divide-y divide-border/70">
                {mod.lessons.map((les) => {
                  const done = completedSet.has(les.id);
                  const href =
                    les.type === "quiz" && les.quizId
                      ? `/student/courses/${course.slug}/quizzes/${les.quizId}`
                      : `/student/courses/${course.slug}/lessons/${les.id}`;
                  return (
                    <Link
                      key={les.id}
                      href={href}
                      className="px-5 py-3.5 flex items-center justify-between hover:bg-secondary/30 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5 text-sm text-foreground">
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : les.type === "video" ? (
                          <PlayCircle className="w-4 h-4 text-primary shrink-0" />
                        ) : les.type === "quiz" ? (
                          <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                        <span>{les.title}</span>
                      </span>
                      <span className="text-xs text-muted-foreground">{les.durationMinutes}m</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-primary" />
            <span>Announcements</span>
          </h2>
          {announcements.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-5 text-xs text-muted-foreground">
              No announcements yet.
            </div>
          ) : (
            announcements.map((a) => (
              <div key={a.id} className="bg-card border border-border rounded-2xl p-5 space-y-1.5">
                <h3 className="text-sm font-bold text-foreground">{a.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{a.content}</p>
                <p className="text-[11px] text-muted-foreground pt-1">
                  {a.authorName} • {new Date(a.date).toLocaleDateString()}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
