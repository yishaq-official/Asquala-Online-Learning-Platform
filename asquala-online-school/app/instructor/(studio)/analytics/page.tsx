import React from "react";
import { Star, Users, BookOpen } from "lucide-react";
import { StudioKpiCard } from "@/components/instructor/dashboard/studio-kpi-card";
import { requireRole } from "@/modules/auth/guards";
import {
  getInstructorCoursesWithStats,
  getInstructorReviews,
} from "@/modules/queries/instructor";

export default async function InstructorAnalyticsPage() {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const [{ items, kpis }, reviews] = await Promise.all([
    getInstructorCoursesWithStats(session.user.id),
    getInstructorReviews(session.user.id),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Student Analytics
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Enrollment distribution and verified student reviews across your courses.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StudioKpiCard title="Total Students" value={String(kpis.totalStudentsCount)} icon={Users} />
        <StudioKpiCard
          title="Average Rating"
          value={kpis.totalReviewsCount > 0 ? `${kpis.averageRating} ★` : "—"}
          subtitle={`${kpis.totalReviewsCount} reviews`}
          icon={Star}
        />
        <StudioKpiCard title="Published Courses" value={String(kpis.publishedCoursesCount)} icon={BookOpen} />
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-foreground">Course Breakdown</h2>
        {items.length === 0 ? (
          <p className="text-xs text-muted-foreground">No courses yet.</p>
        ) : (
          <div className="divide-y divide-border/70">
            {items.map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between text-xs gap-4">
                <span className="font-semibold text-foreground">{c.title}</span>
                <span className="text-muted-foreground shrink-0">
                  {c.enrolledStudentsCount} students • {c.reviewsCount > 0 ? `${c.averageRating} ★` : "No ratings"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-foreground">Recent Reviews</h2>
        {reviews.length === 0 ? (
          <p className="text-xs text-muted-foreground">No student reviews yet.</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="p-4 rounded-xl bg-secondary/30 border border-border text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <strong className="text-foreground">{r.studentName}</strong>
                  <span className="text-amber-600 font-bold">{r.rating} ★</span>
                </div>
                <p className="text-muted-foreground">{r.comment}</p>
                <p className="text-[11px] text-muted-foreground">{r.courseTitle} • {r.createdAt}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
