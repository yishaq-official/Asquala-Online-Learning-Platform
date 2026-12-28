import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, BookOpen, Users, Settings, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/modules/auth/guards";
import { getInstructorCoursesWithStats } from "@/modules/queries/instructor";

export default async function InstructorCoursesPage() {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const { items } = await getInstructorCoursesWithStats(session.user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            My Courses
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage curriculum, YouTube lessons, quizzes, and pricing.
          </p>
        </div>
        <Link href="/instructor/courses/create">
          <Button variant="primary" size="md" className="gap-2">
            <Plus className="w-4 h-4" />
            <span>Create Course</span>
          </Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="bg-card border border-border rounded-3xl p-10 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-primary mx-auto" />
          <h2 className="text-lg font-bold text-foreground">No courses yet</h2>
          <p className="text-sm text-muted-foreground">
            Create your first course and add YouTube video lessons.
          </p>
          <Link href="/instructor/courses/create">
            <Button variant="primary" size="sm">Create Your First Course</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((course) => (
            <div key={course.id} className="bg-card border border-border rounded-2xl overflow-hidden flex flex-col">
              <div className="relative aspect-video bg-secondary">
                <Image src={course.thumbnailUrl} alt={course.title} fill className="object-cover" />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-primary">{course.category}</span>
                    <span className="px-2 py-0.5 rounded-full bg-secondary border border-border capitalize text-foreground">
                      {course.status.replace("_", " ")}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-foreground line-clamp-2">{course.title}</h3>
                  <p className="text-xs text-muted-foreground inline-flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {course.enrolledStudentsCount}
                    </span>
                    <span>{course.totalLessonsCount} lessons</span>
                    <span>{course.price > 0 ? `ETB ${course.price}` : "Free"}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-border">
                  <Link href={`/instructor/courses/${course.id}/curriculum`} className="flex-1">
                    <Button variant="primary" size="sm" className="w-full gap-1.5 text-xs">
                      <Layers className="w-3.5 h-3.5" /> Curriculum
                    </Button>
                  </Link>
                  <Link href={`/instructor/courses/${course.id}/settings`}>
                    <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                      <Settings className="w-3.5 h-3.5" /> Settings
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
