import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { requireSession } from "@/modules/auth/guards";
import { getStudentDashboardData } from "@/modules/queries/student";
import { BookOpen, Compass, ArrowRight, CheckCircle2 } from "lucide-react";

export default async function StudentCoursesPage() {
  const session = await requireSession("/login");
  const { enrolledCourses } = await getStudentDashboardData(session.user.id);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            My Courses
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {enrolledCourses.length} enrolled{" "}
            {enrolledCourses.length === 1 ? "course" : "courses"}
          </p>
        </div>
        <Link
          href="/student/explore"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover transition-colors whitespace-nowrap"
        >
          <Compass className="w-4 h-4" />
          <span>Explore Catalog</span>
        </Link>
      </div>

      {enrolledCourses.length === 0 ? (
        <div className="bg-card border border-border rounded-3xl p-10 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-primary mx-auto" />
          <h2 className="text-lg font-bold text-foreground">
            No enrolled courses yet
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Browse available courses and enroll to start learning.
          </p>
          <Link
            href="/student/explore"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover transition-colors mt-2"
          >
            <span>Browse Courses</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {enrolledCourses.map((course) => (
            <Link
              key={course.courseId}
              href={`/student/courses/${course.slug}`}
              className="group bg-card border border-border rounded-2xl overflow-hidden hover:border-primary-border hover:shadow-xs transition-all flex flex-col"
            >
              <div className="relative aspect-video bg-secondary">
                <Image
                  src={course.thumbnailUrl}
                  alt={course.title}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-primary">
                    <span>{course.category}</span>
                    {course.isCompleted && (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Completed
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors line-clamp-2">
                    {course.title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {course.instructorName}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {course.completedLessons}/{course.totalLessons} lessons
                    </span>
                    <span className="font-semibold text-foreground">
                      {course.progressPercentage}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${course.progressPercentage}%` }}
                    />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
