import React from "react";
import Link from "next/link";
import { Coins, Users, Award, Landmark, BookCheck, ShieldCheck } from "lucide-react";
import { requireRole } from "@/modules/auth/guards";
import { getAdminOverviewData } from "@/modules/queries/admin";

export default async function AdminDashboardPage() {
  await requireRole(["admin"], "/admin/login");
  const { kpis, pendingApps, pendingCourses, pendingPayouts, recentLogs } =
    await getAdminOverviewData();

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Executive Dashboard
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Live platform overview across users, courses, payouts, and audit logs.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Gross Volume</span>
            <Coins className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-foreground">ETB {kpis.grossGmv.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">
            Platform share: ETB {kpis.platformTakeRateRevenue.toLocaleString()}
          </p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Learners</span>
            <Users className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-foreground">{kpis.activeLearners}</p>
          <p className="text-xs text-muted-foreground">
            {kpis.accreditedTeachers} instructors
          </p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Pending Reviews</span>
            <BookCheck className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-foreground">
            {kpis.pendingAccreditationsCount + kpis.pendingCourseReviewsCount}
          </p>
          <p className="text-xs text-muted-foreground">
            {kpis.pendingAccreditationsCount} teachers • {kpis.pendingCourseReviewsCount} courses
          </p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
            <span>Pending Payouts</span>
            <Landmark className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-foreground">
            ETB {kpis.pendingPayoutsEtb.toLocaleString()}
          </p>
          <p className="text-xs text-muted-foreground">{kpis.pendingPayoutsCount} requests</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground inline-flex items-center gap-2">
              <Award className="w-4 h-4 text-primary" /> Pending Accreditations
            </h2>
            <Link href="/admin/accreditation" className="text-xs font-semibold text-primary hover:underline">
              View All
            </Link>
          </div>
          {pendingApps.length === 0 ? (
            <p className="text-xs text-muted-foreground">No pending teacher applications.</p>
          ) : (
            <div className="divide-y divide-border/70">
              {pendingApps.map((a) => (
                <Link
                  key={a.id}
                  href={`/admin/accreditation/${a.id}`}
                  className="py-3 flex items-center justify-between text-xs hover:text-primary"
                >
                  <span className="font-semibold">{a.fullName}</span>
                  <span className="text-muted-foreground">{a.primarySubject}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground inline-flex items-center gap-2">
              <BookCheck className="w-4 h-4 text-primary" /> Pending Courses
            </h2>
            <Link href="/admin/courses" className="text-xs font-semibold text-primary hover:underline">
              View All
            </Link>
          </div>
          {pendingCourses.length === 0 ? (
            <p className="text-xs text-muted-foreground">No courses awaiting review.</p>
          ) : (
            <div className="divide-y divide-border/70">
              {pendingCourses.map((c) => (
                <Link
                  key={c.course.id}
                  href={`/admin/courses/${c.course.id}`}
                  className="py-3 flex items-center justify-between text-xs hover:text-primary"
                >
                  <span className="font-semibold">{c.course.title}</span>
                  <span className="text-muted-foreground">{c.instructorName}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground inline-flex items-center gap-2">
              <Landmark className="w-4 h-4 text-primary" /> Pending Payout Requests
            </h2>
            <Link href="/admin/payouts" className="text-xs font-semibold text-primary hover:underline">
              Manage
            </Link>
          </div>
          {pendingPayouts.length === 0 ? (
            <p className="text-xs text-muted-foreground">All payout requests settled.</p>
          ) : (
            <div className="divide-y divide-border/70">
              {pendingPayouts.map((p) => (
                <div key={p.payout.id} className="py-3 flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">{p.instructorName}</span>
                  <span className="font-semibold text-primary">
                    ETB {p.payout.amountEtb.toLocaleString()} ({p.payout.channel})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" /> Recent Audit Log
            </h2>
            <Link href="/admin/settings" className="text-xs font-semibold text-primary hover:underline">
              Full Log
            </Link>
          </div>
          {recentLogs.length === 0 ? (
            <p className="text-xs text-muted-foreground">No audit entries recorded yet.</p>
          ) : (
            <div className="divide-y divide-border/70">
              {recentLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-2.5 text-xs space-y-0.5">
                  <p className="font-semibold text-foreground">{log.summary}</p>
                  <p className="text-muted-foreground">
                    {log.actorName} • {log.createdAt.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
