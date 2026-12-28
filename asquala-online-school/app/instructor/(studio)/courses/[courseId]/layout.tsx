import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Layers, CheckSquare, Settings } from "lucide-react";
import { requireRole } from "@/modules/auth/guards";
import { getInstructorCourseForEditor } from "@/modules/queries/instructor";

export default async function InstructorCourseEditorLayout({
  children,
  params,
}: {
  children: React.ReactNode;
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
    <div className="space-y-6">
      <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Link
              href="/instructor/courses"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Courses
            </Link>
            <h1 className="text-xl font-bold text-foreground">{data.course.title}</h1>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-secondary border border-border capitalize">
            {data.course.status.replace("_", " ")}
          </span>
        </div>
        <div className="flex items-center gap-2 border-t border-border pt-3 text-xs font-semibold">
          <Link
            href={`/instructor/courses/${courseId}/curriculum`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-secondary text-foreground"
          >
            <Layers className="w-3.5 h-3.5 text-primary" /> Curriculum
          </Link>
          <Link
            href={`/instructor/courses/${courseId}/quizzes`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-secondary text-foreground"
          >
            <CheckSquare className="w-3.5 h-3.5 text-primary" /> Quizzes
          </Link>
          <Link
            href={`/instructor/courses/${courseId}/settings`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-secondary text-foreground"
          >
            <Settings className="w-3.5 h-3.5 text-primary" /> Settings
          </Link>
        </div>
      </div>
      {children}
    </div>
  );
}
