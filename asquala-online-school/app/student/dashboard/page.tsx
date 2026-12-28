import * as React from "react";
import Link from "next/link";
import { JumpBackInCard } from "@/components/student/dashboard/jump-back-in-card";
import { StudentStatCard } from "@/components/student/dashboard/student-stat-card";
import { EnrolledPreviewList } from "@/components/student/dashboard/enrolled-preview-list";
import { UpcomingDeadlinesCard } from "@/components/student/dashboard/upcoming-deadlines-card";
import { WeeklyGoalWidget } from "@/components/student/dashboard/weekly-goal-widget";
import { requireSession } from "@/modules/auth/guards";
import { getStudentDashboardData } from "@/modules/queries/student";
import { BookOpen, Clock, Flame, Award, Compass } from "lucide-react";

export default async function StudentDashboardPage() {
  const session = await requireSession("/login");
  const firstName = session.user.name?.trim().split(/\s+/)[0] || "Learner";
  const {
    stats,
    jumpBackIn,
    enrolledCourses,
    weeklyCompletedHours,
    weeklyGoalHours,
  } = await getStudentDashboardData(session.user.id);

  const inProgressCount = enrolledCourses.filter((c) => !c.isCompleted).length;

  return (
    <div className="space-y-8 animate-in fade-in-0 duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Welcome back, {firstName}!
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {enrolledCourses.length > 0
              ? `You have ${inProgressCount} active ${inProgressCount === 1 ? "course" : "courses"} in progress.`
              : "Explore the catalog and enroll in your first course to start tracking progress."}
          </p>
        </div>

        {stats.currentStreakDays > 0 && (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold w-fit">
            <Flame className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>
              {stats.currentStreakDays}-Day Learning Streak Active
            </span>
          </div>
        )}
      </div>

      {jumpBackIn ? (
        <JumpBackInCard item={jumpBackIn} />
      ) : (
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-foreground">
              {enrolledCourses.length > 0
                ? "All enrolled lessons completed"
                : "Ready to start learning?"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {enrolledCourses.length > 0
                ? "Browse more courses to keep building your skills."
                : "Choose a course from the catalog to begin watching lessons and earning certificates."}
            </p>
          </div>
          <Link
            href="/student/explore"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover transition-colors whitespace-nowrap"
          >
            <Compass className="w-4 h-4" />
            <span>Explore Courses</span>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StudentStatCard
          label="Enrolled Courses"
          value={stats.enrolledCoursesCount}
          subtext={`${inProgressCount} active in progress`}
          icon={BookOpen}
          variant="primary"
        />
        <StudentStatCard
          label="Hours Learned"
          value={`${stats.totalHoursLearned}h`}
          subtext={`+${weeklyCompletedHours} hrs this week`}
          icon={Clock}
          variant="slate"
        />
        <StudentStatCard
          label="Current Streak"
          value={`${stats.currentStreakDays} ${stats.currentStreakDays === 1 ? "Day" : "Days"}`}
          subtext={stats.currentStreakDays > 0 ? "Keep studying daily" : "Complete a lesson today"}
          icon={Flame}
          variant="amber"
        />
        <StudentStatCard
          label="Certificates"
          value={stats.completedCertificatesCount}
          subtext="Verified credentials"
          icon={Award}
          variant="primary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          <EnrolledPreviewList courses={enrolledCourses} />
        </div>

        <div className="space-y-6">
          <UpcomingDeadlinesCard deadlines={[]} />
          <WeeklyGoalWidget
            completedHours={weeklyCompletedHours}
            targetHours={weeklyGoalHours}
          />
        </div>
      </div>
    </div>
  );
}
