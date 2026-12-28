"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { reviewInstructorApplication } from "@/modules/admin/actions";

export function AdminAccreditationDecision({
  applicationId,
}: {
  applicationId: string;
}) {
  const router = useRouter();
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const decide = async (decision: "approved" | "action_required" | "rejected") => {
    setLoading(true);
    setMsg(null);
    try {
      await reviewInstructorApplication({
        applicationId,
        decision,
        notes: notes.trim() || `Marked as ${decision} by admin.`,
      });
      setMsg(`Application marked as ${decision.replace("_", " ")}.`);
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed to save ruling.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
      <h2 className="text-base font-bold text-foreground">Review Decision</h2>
      {msg && <p className="text-xs font-semibold text-primary">{msg}</p>}
      <textarea
        rows={3}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Add review notes for the applicant..."
        className="w-full p-3 rounded-xl border border-border bg-background text-sm"
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="primary" size="sm" isLoading={loading} onClick={() => decide("approved")}>
          Approve &amp; Grant Instructor Role
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={loading} onClick={() => decide("action_required")}>
          Request Revision
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={loading} onClick={() => decide("rejected")}>
          Reject
        </Button>
      </div>
    </div>
  );
}
