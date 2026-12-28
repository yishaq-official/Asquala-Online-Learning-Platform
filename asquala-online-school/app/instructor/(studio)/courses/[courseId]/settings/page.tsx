import React from "react";
import { notFound } from "next/navigation";
import { requireRole } from "@/modules/auth/guards";
import { getInstructorCourseForEditor } from "@/modules/queries/instructor";
import { CourseSettingsClient } from "@/components/instructor/course-settings/course-settings-client";

export default async function InstructorCourseSettingsPage({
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
    <CourseSettingsClient
      course={{
        id: data.course.id,
        title: data.course.title,
        subtitle: data.course.subtitle,
        description: data.course.description,
        isPaid: data.course.isPaid,
        priceEtb: data.course.priceEtb,
        status: data.course.status,
      }}
    />
  );
}
