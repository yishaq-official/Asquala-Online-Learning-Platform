"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Save,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LessonPlayerFrame } from "@/components/student/classroom/lesson-player-frame";
import { RequestCertificateButton } from "@/components/student/course-hub/request-certificate-button";
import {
  markLessonCompleted,
  saveLessonNote,
  toggleLessonCompletion,
} from "@/modules/learning/actions";
import type { CertificateStatus, CourseLesson } from "@/types/student";

export function LessonViewerClient({
  courseId,
  courseSlug,
  courseTitle,
  thumbnailUrl,
  lesson,
  prevLesson,
  nextLesson,
  initialCompleted,
  initialNote,
  totalLessonsCount,
  initialCompletedCount,
  nextUnpassedQuiz,
  certificateStatus,
  certificateCode,
  certificateReviewNote,
}: {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  thumbnailUrl: string;
  lesson: CourseLesson;
  prevLesson: { id: string; title: string; type: string; quizId?: string } | null;
  nextLesson: { id: string; title: string; type: string; quizId?: string } | null;
  initialCompleted: boolean;
  initialNote: string;
  totalLessonsCount: number;
  initialCompletedCount: number;
  nextUnpassedQuiz: { id: string; title: string } | null;
  certificateStatus: CertificateStatus | null;
  certificateCode: string | null;
  certificateReviewNote: string | null;
}) {
  const router = useRouter();
  const [completed, setCompleted] = React.useState(initialCompleted);
  const [completedCount, setCompletedCount] = React.useState(initialCompletedCount);
  const [autoCompletedNotice, setAutoCompletedNotice] = React.useState(false);
  const [isToggling, setIsToggling] = React.useState(false);
  const [note, setNote] = React.useState(initialNote);
  const [savingNote, setSavingNote] = React.useState(false);
  const [noteSaved, setNoteSaved] = React.useState(false);
  const [isTheater, setIsTheater] = React.useState(false);

  const linkFor = (target: { id: string; type: string; quizId?: string }) =>
    target.type === "quiz" && target.quizId
      ? `/student/courses/${courseSlug}/quizzes/${target.quizId}`
      : `/student/courses/${courseSlug}/lessons/${target.id}`;

  const allLessonsDone =
    totalLessonsCount > 0 && completedCount >= totalLessonsCount;

  const handleToggleComplete = async () => {
    setIsToggling(true);
    setAutoCompletedNotice(false);
    try {
      const res = await toggleLessonCompletion(lesson.id);
      setCompleted(res.completed);
      setCompletedCount((prev) =>
        res.completed ? Math.min(totalLessonsCount, prev + 1) : Math.max(0, prev - 1)
      );
      router.refresh();
    } finally {
      setIsToggling(false);
    }
  };

  const handleVideoEnded = React.useCallback(async () => {
    if (completed) return;
    try {
      const res = await markLessonCompleted(lesson.id);
      setCompleted(true);
      setCompletedCount(res.completedCount);
      setAutoCompletedNotice(true);
      router.refresh();
    } catch {
      // Keep manual Mark Complete button available if auto-save fails
    }
  }, [completed, lesson.id, router]);

  const handleSaveNote = async () => {
    setSavingNote(true);
    setNoteSaved(false);
    try {
      await saveLessonNote(lesson.id, note);
      setNoteSaved(true);
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/student/courses/${courseSlug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{courseTitle}</span>
        </Link>

        <div className="flex items-center gap-3">
          <span className="text-[11px] font-medium text-muted-foreground hidden sm:inline">
            {completedCount}/{totalLessonsCount} lessons completed
          </span>
          <Button
            type="button"
            variant={completed ? "outline" : "primary"}
            size="sm"
            isLoading={isToggling}
            onClick={handleToggleComplete}
            className="gap-1.5"
          >
            {completed ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <Circle className="w-4 h-4" />
            )}
            <span>{completed ? "Completed" : "Mark Complete"}</span>
          </Button>
        </div>
      </div>

      {autoCompletedNotice && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
          <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Video finished — this lesson was automatically marked complete!
            {allLessonsDone
              ? nextUnpassedQuiz
                ? " Head to the quiz below to finish the course."
                : " You can now finish the course and request your certificate."
              : ""}
          </span>
        </div>
      )}

      <LessonPlayerFrame
        type={lesson.type}
        title={lesson.title}
        durationMinutes={lesson.durationMinutes}
        thumbnailUrl={thumbnailUrl}
        videoUrl={lesson.videoUrl}
        readingContent={lesson.readingContent}
        onEnded={handleVideoEnded}
        isTheaterMode={isTheater}
        onToggleTheater={() => setIsTheater((p) => !p)}
      />

      <div className="bg-card border border-border rounded-2xl p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground">Personal Notes</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={savingNote}
            onClick={handleSaveNote}
            className="gap-1.5 text-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{noteSaved ? "Saved" : "Save Note"}</span>
          </Button>
        </div>
        <textarea
          rows={4}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setNoteSaved(false);
          }}
          placeholder="Write your notes for this lesson..."
          className="w-full p-3.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>

      {/* Navigation / Course Completion Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {prevLesson ? (
          <Link
            href={linkFor(prevLesson)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-secondary"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </Link>
        ) : (
          <span />
        )}

        {nextLesson ? (
          <Link
            href={linkFor(nextLesson)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover"
          >
            <span>Next: {nextLesson.title}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        ) : nextUnpassedQuiz ? (
          <Link
            href={`/student/courses/${courseSlug}/quizzes/${nextUnpassedQuiz.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary-hover transition-colors"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Continue to Quiz: {nextUnpassedQuiz.title}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        ) : (
          <RequestCertificateButton
            courseId={courseId}
            initialStatus={certificateStatus}
            verificationCode={certificateCode}
            reviewNote={certificateReviewNote}
            disabled={!allLessonsDone}
            label={
              allLessonsDone
                ? "Finish Course & Request Certificate"
                : "Complete All Lessons to Finish"
            }
          />
        )}
      </div>
    </div>
  );
}
