import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/modules/auth/guards";
import { getAdminCourses } from "@/modules/queries/admin";
import { AdminCourseDecision } from "@/components/admin/courses/admin-course-decision";

export default async function AdminCourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireRole(["admin"], "/admin/login");
  const rows = await getAdminCourses();
  const row = rows.find((r) => r.course.id === id);
  if (!row) notFound();

  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/admin/courses" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Courses
      </Link>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{row.course.title}</h1>
            <p className="text-xs text-muted-foreground">
              {row.instructorName} ({row.instructorEmail}) • {row.lessonsCount} lessons
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-secondary border border-border capitalize">
            {row.course.status.replace("_", " ")}
          </span>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">{row.course.description}</p>
      </div>

      <AdminCourseDecision courseId={row.course.id} />
    </div>
  );
}
