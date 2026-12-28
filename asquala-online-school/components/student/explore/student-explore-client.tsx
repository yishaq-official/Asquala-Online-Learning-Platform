"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, BookOpen, Star, Clock, CheckCircle2 } from "lucide-react";
import type { CourseCatalogItem } from "@/types/student";

export function StudentExploreClient({
  courses,
}: {
  courses: CourseCatalogItem[];
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = React.useState(searchParams.get("q") || "");
  const [category, setCategory] = React.useState(
    searchParams.get("category") || "All"
  );

  const categories = React.useMemo(() => {
    const unique = new Set(courses.map((c) => c.category));
    return ["All", ...Array.from(unique)];
  }, [courses]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      if (category !== "All" && c.category !== category) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.instructor.name.toLowerCase().includes(q)
      );
    });
  }, [courses, query, category]);

  const updateUrl = (nextQ: string, nextCat: string) => {
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextCat !== "All") params.set("category", nextCat);
    const qs = params.toString();
    router.replace(qs ? `/student/explore?${qs}` : "/student/explore", {
      scroll: false,
    });
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Explore Courses
        </h1>
        <p className="text-sm text-muted-foreground">
          Discover published courses available for enrollment.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              updateUrl(e.target.value, category);
            }}
            placeholder="Search courses by title, category, or instructor..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card text-sm text-foreground focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                updateUrl(query, cat);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                category === cat
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-secondary"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-card border border-border rounded-3xl p-10 text-center space-y-2">
          <BookOpen className="w-10 h-10 text-muted-foreground mx-auto" />
          <h2 className="text-base font-bold text-foreground">
            No matching courses found
          </h2>
          <p className="text-xs text-muted-foreground">
            Try clearing your search or selecting another category.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((course) => (
            <Link
              key={course.id}
              href={
                course.isEnrolled
                  ? `/student/courses/${course.slug}`
                  : `/student/explore/${course.slug}`
              }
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
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-primary">{course.category}</span>
                    <span className="text-muted-foreground">{course.level}</span>
                  </div>
                  <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors line-clamp-2">
                    {course.title}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {course.summary}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {course.instructor.name}
                  </p>
                </div>

                <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {course.durationHours}h
                    </span>
                    {course.reviewCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                        <Star className="w-3.5 h-3.5 fill-amber-500" />
                        {course.rating}
                      </span>
                    )}
                  </div>
                  {course.isEnrolled ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Enrolled
                    </span>
                  ) : (
                    <span className="font-bold text-primary">
                      {course.price}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
