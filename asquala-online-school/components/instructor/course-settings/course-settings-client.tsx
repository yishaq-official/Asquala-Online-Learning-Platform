"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { submitCourseForReview, updateCourseSettings } from "@/modules/courses/actions";

export function CourseSettingsClient({
  course,
}: {
  course: {
    id: string;
    title: string;
    subtitle: string;
    description: string;
    isPaid: boolean;
    priceEtb: number;
    status: string;
  };
}) {
  const router = useRouter();
  const [title, setTitle] = useState(course.title);
  const [subtitle, setSubtitle] = useState(course.subtitle);
  const [description, setDescription] = useState(course.description);
  const [isPaid, setIsPaid] = useState(course.isPaid);
  const [priceEtb, setPriceEtb] = useState(course.priceEtb);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await updateCourseSettings(course.id, {
        title,
        subtitle,
        description,
        isPaid,
        priceEtb: isPaid ? Number(priceEtb) : 0,
      });
      setMsg("Settings saved.");
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-6 space-y-5 max-w-2xl">
      {msg && (
        <div className="p-3 rounded-xl bg-primary-light border border-primary-border text-xs font-semibold text-primary">
          {msg}
        </div>
      )}
      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="set-title">Title</Label>
          <Input id="set-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="set-sub">Subtitle</Label>
          <Input id="set-sub" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="set-desc">Description</Label>
          <textarea
            id="set-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 rounded-xl border border-border bg-background text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <input id="set-paid" type="checkbox" checked={isPaid} onChange={(e) => setIsPaid(e.target.checked)} />
          <Label htmlFor="set-paid">Paid Course (ETB)</Label>
        </div>
        {isPaid && (
          <div className="max-w-xs space-y-1.5">
            <Label htmlFor="set-price">Price (ETB)</Label>
            <Input id="set-price" type="number" min={0} value={priceEtb} onChange={(e) => setPriceEtb(Number(e.target.value))} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button type="submit" variant="primary" size="sm" isLoading={saving}>
            Save Settings
          </Button>
          {course.status === "draft" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={async () => {
                await submitCourseForReview(course.id);
                setMsg("Submitted for review.");
                router.refresh();
              }}
            >
              Submit for Review
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
