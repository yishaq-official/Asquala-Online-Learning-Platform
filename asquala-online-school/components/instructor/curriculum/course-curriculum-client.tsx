"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, PlayCircle, FileText, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { upsertCourseModule, upsertLesson } from "@/modules/courses/actions";

interface EditorLesson {
  id: string;
  title: string;
  type: string;
  durationMinutes: number;
  youtubeUrl: string | null;
}

interface EditorModule {
  id: string;
  title: string;
  sortOrder: number;
  lessons: EditorLesson[];
}

export function CourseCurriculumClient({
  courseId,
  initialModules,
}: {
  courseId: string;
  initialModules: EditorModule[];
}) {
  const router = useRouter();
  const [newModTitle, setNewModTitle] = useState("");
  const [addingMod, setAddingMod] = useState(false);
  const [targetModId, setTargetModId] = useState(initialModules[0]?.id ?? "");
  const [lesTitle, setLesTitle] = useState("");
  const [lesType, setLesType] = useState<"video" | "reading">("video");
  const [lesDuration, setLesDuration] = useState(15);
  const [lesYoutubeUrl, setLesYoutubeUrl] = useState("");
  const [lesMarkdown, setLesMarkdown] = useState("");
  const [addingLes, setAddingLes] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModTitle.trim()) return;
    setAddingMod(true);
    setMessage(null);
    try {
      const mod = await upsertCourseModule({
        courseId,
        title: newModTitle.trim(),
        sortOrder: initialModules.length + 1,
      });
      setNewModTitle("");
      if (!targetModId) setTargetModId(mod.id);
      setMessage("Module added.");
      router.refresh();
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : "Failed to add module.");
    } finally {
      setAddingMod(false);
    }
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetModId || !lesTitle.trim()) return;
    setAddingLes(true);
    setMessage(null);
    try {
      await upsertLesson({
        moduleId: targetModId,
        title: lesTitle.trim(),
        type: lesType,
        durationMinutes: Number(lesDuration) || 10,
        youtubeUrl: lesType === "video" ? lesYoutubeUrl : null,
        readingMarkdown: lesType === "reading" ? lesMarkdown : null,
      });
      setLesTitle("");
      setLesYoutubeUrl("");
      setLesMarkdown("");
      setMessage("Lesson added.");
      router.refresh();
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : "Failed to add lesson.");
    } finally {
      setAddingLes(false);
    }
  };

  return (
    <div className="space-y-6">
      {message && (
        <div className="p-3 rounded-xl bg-primary-light border border-primary-border text-xs font-semibold text-primary">
          {message}
        </div>
      )}

      <div className="space-y-4">
        {initialModules.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl p-6 text-xs text-muted-foreground">
            No modules yet. Add your first module below.
          </div>
        ) : (
          initialModules.map((mod) => (
            <div key={mod.id} className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 bg-secondary/40 font-bold text-sm text-foreground">
                {mod.title}
              </div>
              <div className="divide-y divide-border/70">
                {mod.lessons.length === 0 ? (
                  <p className="px-5 py-3 text-xs text-muted-foreground">No lessons in this module.</p>
                ) : (
                  mod.lessons.map((les) => (
                    <div key={les.id} className="px-5 py-3 flex items-center justify-between text-xs">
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
                    </div>
                  ))
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleAddModule} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-foreground">Add Module</h2>
          <Input
            value={newModTitle}
            onChange={(e) => setNewModTitle(e.target.value)}
            placeholder="e.g. Module 2: Advanced Patterns"
            required
          />
          <Button type="submit" variant="primary" size="sm" isLoading={addingMod} className="gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Add Module
          </Button>
        </form>

        <form onSubmit={handleAddLesson} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-foreground">Add Lesson</h2>
          <select
            value={targetModId}
            onChange={(e) => setTargetModId(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            required
          >
            <option value="">Select module...</option>
            {initialModules.map((m) => (
              <option key={m.id} value={m.id}>{m.title}</option>
            ))}
          </select>
          <Input value={lesTitle} onChange={(e) => setLesTitle(e.target.value)} placeholder="Lesson title" required />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={lesType}
              onChange={(e) => setLesType(e.target.value as "video" | "reading")}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="video">YouTube Video</option>
              <option value="reading">Reading (Markdown)</option>
            </select>
            <Input
              type="number"
              min={1}
              value={lesDuration}
              onChange={(e) => setLesDuration(Number(e.target.value))}
              placeholder="Minutes"
            />
          </div>
          {lesType === "video" ? (
            <div className="space-y-1">
              <Label htmlFor="yt-url" className="text-xs">YouTube URL or Video ID</Label>
              <Input
                id="yt-url"
                value={lesYoutubeUrl}
                onChange={(e) => setLesYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
              />
            </div>
          ) : (
            <textarea
              rows={4}
              value={lesMarkdown}
              onChange={(e) => setLesMarkdown(e.target.value)}
              placeholder="Write lesson content in Markdown..."
              className="w-full p-3 rounded-lg border border-border bg-background text-sm"
            />
          )}
          <Button type="submit" variant="primary" size="sm" isLoading={addingLes} className="gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Add Lesson
          </Button>
        </form>
      </div>
    </div>
  );
}
