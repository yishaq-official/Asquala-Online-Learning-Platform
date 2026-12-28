"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LessonPlayerFrame } from "@/components/student/classroom/lesson-player-frame";
import { saveLessonNote, toggleLessonCompletion } from "@/modules/learning/actions";
import type { CourseLesson } from "@/types/student";

export function LessonViewerClient({
  courseSlug,
  courseTitle,
  thumbnailUrl,
  lesson,
  prevLesson,
  nextLesson,
  initialCompleted,
  initialNote,
}: {
  courseSlug: string;
  courseTitle: string;
  thumbnailUrl: string;
  lesson: CourseLesson;
  prevLesson: { id: string; title: string; type: string; quizId?: string } | null;
  nextLesson: { id: string; title: string; type: string; quizId?: string } | null;
  initialCompleted: boolean;
  initialNote: string;
}) {
  const router = useRouter();
  const [completed, setCompleted] = React.useState(initialCompleted);
  const [isToggling, setIsToggling] = React.useState(false);
  const [note, setNote] = React.useState(initialNote);
  const [savingNote, setSavingNote] = React.useState(false);
  const [noteSaved, setNoteSaved] = React.useState(false);
  const [isTheater, setIsTheater] = React.useState(false);

  const linkFor = (target: { id: string; type: string; quizId?: string }) =>
    target.type === "quiz" && target.quizId
      ? `/student/courses/${courseSlug}/quizzes/${target.quizId}`
      : `/student/courses/${courseSlug}/lessons/${target.id}`;

  const handleToggleComplete = async () => {
    setIsToggling(true);
    try {
      const res = await toggleLessonCompletion(lesson.id);
      setCompleted(res.completed);
      router.refresh();
    } finally {
      setIsToggling(false);
    }
  };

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

      <LessonPlayerFrame
        type={lesson.type}
        title={lesson.title}
        durationMinutes={lesson.durationMinutes}
        thumbnailUrl={thumbnailUrl}
        videoUrl={lesson.videoUrl}
        readingContent={lesson.readingContent}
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

      <div className="flex items-center justify-between gap-3 pt-2">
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
        {nextLesson && (
          <Link
            href={linkFor(nextLesson)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover"
          >
            <span>Next: {nextLesson.title}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
