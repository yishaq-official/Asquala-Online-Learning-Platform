import React from "react";
import { requireRole } from "@/modules/auth/guards";
import { listActiveCategories } from "@/modules/courses/actions";
import { CreateCourseClient } from "@/components/instructor/courses/create-course-client";

export default async function CreateCoursePage() {
  await requireRole(["instructor", "admin"], "/instructor/login");
  const categories = await listActiveCategories();
  return <CreateCourseClient categories={categories.map((c) => ({ id: c.id, name: c.name }))} />;
}
