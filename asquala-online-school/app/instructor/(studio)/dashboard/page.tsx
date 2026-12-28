import React from "react";
import Link from "next/link";
import { Coins, Users, Star, BookOpen, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StudioKpiCard } from "@/components/instructor/dashboard/studio-kpi-card";
import { TopCoursesOverview } from "@/components/instructor/dashboard/top-courses-overview";
import { requireRole } from "@/modules/auth/guards";
import {
  getInstructorCoursesWithStats,
  getInstructorQaThreads,
  getInstructorRecentEnrollments,
} from "@/modules/queries/instructor";

export default async function InstructorDashboardPage() {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const [{ items, kpis }, recentEnrollments, qaThreads] = await Promise.all([
    getInstructorCoursesWithStats(session.user.id),
    getInstructorRecentEnrollments(session.user.id),
    getInstructorQaThreads(session.user.id),
  ]);

  const openQa = qaThreads.filter((t) => !t.isResolved);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-light text-primary border border-primary-border">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>INSTRUCTOR STUDIO</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Welcome back, {session.user.name?.trim().split(/\s+/)[0] || "Instructor"}!
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Live overview of your courses, enrollments, revenue, and student questions.
          </p>
        </div>

        <Link href="/instructor/courses/create" className="shrink-0">
          <Button variant="primary" size="md" className="gap-2 shadow-xs">
            <Plus className="w-4 h-4" />
            <span>Create New Course</span>
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StudioKpiCard
          title="Total Revenue"
          value={`ETB ${kpis.totalRevenueETB.toLocaleString()}`}
          subtitle={`ETB ${kpis.revenueThisMonthETB.toLocaleString()} last 30 days`}
          icon={Coins}
        />
        <StudioKpiCard
          title="Active Students"
          value={kpis.totalStudentsCount.toLocaleString()}
          subtitle="Unique enrolled learners"
          icon={Users}
        />
        <StudioKpiCard
          title="Average Rating"
          value={kpis.totalReviewsCount > 0 ? `${kpis.averageRating} ★` : "—"}
          subtitle={`${kpis.totalReviewsCount} reviews`}
          icon={Star}
        />
        <StudioKpiCard
          title="Course Portfolio"
          value={`${items.length} Courses`}
          subtitle={`${kpis.publishedCoursesCount} Published • ${kpis.draftCoursesCount} Draft`}
          icon={BookOpen}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <TopCoursesOverview courses={items} />

          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-foreground">Recent Enrollments</h2>
            {recentEnrollments.length === 0 ? (
              <p className="text-xs text-muted-foreground">No enrollments yet.</p>
            ) : (
              <div className="divide-y divide-border/70">
                {recentEnrollments.map((e) => (
                  <div key={e.id} className="py-3 flex items-center justify-between text-xs gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">{e.studentName}</p>
                      <p className="text-muted-foreground truncate">{e.courseTitle}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-semibold text-emerald-700">
                        {e.amountEtb > 0 ? `ETB ${e.amountEtb}` : "Free"}
                      </p>
                      <p className="text-muted-foreground">{e.enrolledAt}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground">Open Q&amp;A</h2>
              <Link href="/instructor/qa" className="text-xs font-semibold text-primary hover:underline">
                View All
              </Link>
            </div>
            {openQa.length === 0 ? (
              <p className="text-xs text-muted-foreground">All caught up — no open questions.</p>
            ) : (
              <div className="space-y-3">
                {openQa.slice(0, 4).map((q) => (
                  <div key={q.id} className="p-3 rounded-xl bg-secondary/40 border border-border text-xs space-y-1">
                    <p className="font-semibold text-foreground line-clamp-1">{q.title}</p>
                    <p className="text-muted-foreground truncate">
                      {q.authorName} • {q.courseTitle}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
