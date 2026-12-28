import React from "react";
import Link from "next/link";
import { requireRole } from "@/modules/auth/guards";
import { getAdminCourses } from "@/modules/queries/admin";

export default async function AdminCoursesPage() {
  await requireRole(["admin"], "/admin/login");
  const rows = await getAdminCourses();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Course Quality Audit
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Review instructor course submissions and manage publication status.
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        {rows.length === 0 ? (
          <p className="p-8 text-center text-xs text-muted-foreground">No courses found.</p>
        ) : (
          <div className="divide-y divide-border/70">
            {rows.map((r) => (
              <Link
                key={r.course.id}
                href={`/admin/courses/${r.course.id}`}
                className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-secondary/30 transition-colors"
              >
                <div>
                  <p className="font-bold text-sm text-foreground">{r.course.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.instructorName} • {r.lessonsCount} lessons •{" "}
                    {r.course.isPaid ? `ETB ${r.course.priceEtb}` : "Free"}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-secondary border border-border capitalize">
                  {r.course.status.replace("_", " ")}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
