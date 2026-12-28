"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCourse } from "@/modules/courses/actions";

export function CreateCourseClient({
  categories,
}: {
  categories: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [level, setLevel] = useState<"Beginner" | "Intermediate" | "Advanced" | "All Levels">("Beginner");
  const [promoYoutubeUrl, setPromoYoutubeUrl] = useState("");
  const [isPaid, setIsPaid] = useState(false);
  const [priceEtb, setPriceEtb] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const created = await createCourse({
        title,
        subtitle,
        summary: subtitle,
        categoryId: categoryId || null,
        level,
        isPaid,
        priceEtb: isPaid ? Number(priceEtb) : 0,
        promoYoutubeUrl,
      });
      router.push(`/instructor/courses/${created.id}/curriculum`);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create course.");
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link href="/instructor/courses" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Courses
      </Link>
      <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Create New Course</h1>
          <p className="text-xs text-muted-foreground mt-1">Start with basic details, then add modules and YouTube lessons.</p>
        </div>
        {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="course-title" required>Course Title</Label>
            <Input id="course-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Modern Full-Stack Web Development" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="course-subtitle">Short Subtitle</Label>
            <Input id="course-subtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="One-line summary for learners" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="course-cat">Category</Label>
              <select
                id="course-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-foreground"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="course-level">Level</Label>
              <select
                id="course-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as typeof level)}
                className="w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-foreground"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="All Levels">All Levels</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="course-yt">Intro YouTube Video URL (optional)</Label>
            <Input id="course-yt" value={promoYoutubeUrl} onChange={(e) => setPromoYoutubeUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
          </div>
          <div className="flex items-center gap-3">
            <input id="course-paid" type="checkbox" checked={isPaid} onChange={(e) => setIsPaid(e.target.checked)} />
            <Label htmlFor="course-paid">Paid Course (ETB)</Label>
          </div>
          {isPaid && (
            <div className="space-y-1.5 max-w-xs">
              <Label htmlFor="course-price">Price (ETB)</Label>
              <Input id="course-price" type="number" min={0} value={priceEtb} onChange={(e) => setPriceEtb(Number(e.target.value))} />
            </div>
          )}
          <Button type="submit" variant="primary" isLoading={isLoading} className="w-full gap-2">
            <Plus className="w-4 h-4" /> Create Course &amp; Build Curriculum
          </Button>
        </form>
      </div>
    </div>
  );
}
