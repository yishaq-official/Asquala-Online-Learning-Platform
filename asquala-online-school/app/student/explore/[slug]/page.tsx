import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, BookOpen, PlayCircle, FileText, HelpCircle } from "lucide-react";
import { requireSession } from "@/modules/auth/guards";
import { getStudentCourseDetailBySlug } from "@/modules/queries/student";
import { EnrollButton } from "@/components/student/course-preview/enroll-button";

export default async function StudentCoursePreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await requireSession("/login");
  const data = await getStudentCourseDetailBySlug(session.user.id, slug);
  if (!data) notFound();

  const { course, isEnrolled } = data;

  return (
    <div className="space-y-6 sm:space-y-8">
      <Link
        href="/student/explore"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Explore</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card border border-border rounded-3xl overflow-hidden">
            <div className="relative aspect-video bg-secondary">
              <Image
                src={course.thumbnailUrl}
                alt={course.title}
                fill
                className="object-cover"
              />
            </div>
            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-primary-light border border-primary-border text-primary font-semibold">
                  {course.category}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-secondary border border-border text-foreground font-medium">
                  {course.level}
                </span>
                <span className="text-muted-foreground inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {course.durationHours}h
                </span>
                <span className="text-muted-foreground inline-flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  {course.lessonsCount} lessons
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                {course.title}
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {course.description}
              </p>
              <p className="text-xs text-muted-foreground">
                Instructor: <strong className="text-foreground">{course.instructor.name}</strong>
              </p>
            </div>
          </div>

          {course.whatYouWillLearn.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-6 space-y-3">
              <h2 className="text-base font-bold text-foreground">What you will learn</h2>
              <ul className="space-y-2">
                {course.whatYouWillLearn.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-foreground/85">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-foreground">Curriculum</h2>
            {course.modules.length === 0 ? (
              <p className="text-xs text-muted-foreground">No modules published yet.</p>
            ) : (
              <div className="space-y-4">
                {course.modules.map((mod) => (
                  <div key={mod.id} className="border border-border rounded-xl overflow-hidden">
                    <div className="px-4 py-3 bg-secondary/40 text-sm font-bold text-foreground">
                      {mod.title}
                    </div>
                    <ul className="divide-y divide-border/70">
                      {mod.lessons.map((les) => (
                        <li
                          key={les.id}
                          className="px-4 py-2.5 flex items-center justify-between text-xs"
                        >
                          <span className="inline-flex items-center gap-2 text-foreground">
                            {les.type === "video" ? (
                              <PlayCircle className="w-4 h-4 text-primary" />
                            ) : les.type === "quiz" ? (
                              <HelpCircle className="w-4 h-4 text-amber-600" />
                            ) : (
                              <FileText className="w-4 h-4 text-muted-foreground" />
                            )}
                            {les.title}
                          </span>
                          <span className="text-muted-foreground">{les.durationMinutes}m</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 space-y-4 sticky top-20 shadow-2xs">
          <div className="text-2xl font-bold text-primary">
            {course.price || "Free"}
          </div>
          <p className="text-xs text-muted-foreground">
            Includes full access to all video lessons, reading guides, milestone quizzes, and certificate upon completion.
          </p>
          <EnrollButton
            courseId={course.id}
            courseSlug={course.slug}
            isEnrolled={isEnrolled}
            priceLabel={course.price || "Free"}
          />
        </div>
      </div>
    </div>
  );
}
