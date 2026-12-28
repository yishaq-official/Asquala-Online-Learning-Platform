import React from "react";
import { notFound } from "next/navigation";
import { requireRole } from "@/modules/auth/guards";
import { getInstructorCourseForEditor } from "@/modules/queries/instructor";
import { CourseCurriculumClient } from "@/components/instructor/curriculum/course-curriculum-client";

export default async function InstructorCourseCurriculumPage({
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

  const modules = data.mods.map((m) => ({
    id: m.id,
    title: m.title,
    sortOrder: m.sortOrder,
    lessons: data.lessonRows
      .filter((l) => l.moduleId === m.id)
      .map((l) => ({
        id: l.id,
        title: l.title,
        type: l.type,
        durationMinutes: l.durationMinutes,
        youtubeUrl: l.youtubeUrl,
      })),
  }));

  return <CourseCurriculumClient courseId={courseId} initialModules={modules} />;
}
