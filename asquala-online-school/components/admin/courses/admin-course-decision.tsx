"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { reviewCourseSubmission } from "@/modules/admin/actions";

export function AdminCourseDecision({ courseId }: { courseId: string }) {
  const router = useRouter();
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const decide = async (
    decision: "published" | "revision_requested" | "rejected"
  ) => {
    setLoading(true);
    setMsg(null);
    try {
      await reviewCourseSubmission({
        courseId,
        decision,
        notes: notes.trim() || `Marked as ${decision} by admin.`,
      });
      setMsg(`Course updated to ${decision.replace("_", " ")}.`);
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed to update course.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
      <h2 className="text-base font-bold text-foreground">Publication Decision</h2>
      {msg && <p className="text-xs font-semibold text-primary">{msg}</p>}
      <textarea
        rows={3}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Review feedback..."
        className="w-full p-3 rounded-xl border border-border bg-background text-sm"
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="primary" size="sm" isLoading={loading} onClick={() => decide("published")}>
          Approve &amp; Publish
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={loading} onClick={() => decide("revision_requested")}>
          Request Revision
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={loading} onClick={() => decide("rejected")}>
          Reject
        </Button>
      </div>
    </div>
  );
}
