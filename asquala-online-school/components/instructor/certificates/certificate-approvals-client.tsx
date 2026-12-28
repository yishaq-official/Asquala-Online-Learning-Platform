"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Award, CheckCircle2, Clock, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  reviewCertificateRequest,
  type InstructorCertificateRequestRow,
} from "@/modules/certificates/actions";

export function CertificateApprovalsClient({
  initialRequests,
}: {
  initialRequests: InstructorCertificateRequestRow[];
}) {
  const router = useRouter();
  const [requests, setRequests] = React.useState(initialRequests);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [notes, setNotes] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);

  const handleDecision = async (
    certificateId: string,
    decision: "approved" | "rejected"
  ) => {
    setBusyId(certificateId);
    setError(null);
    try {
      await reviewCertificateRequest({
        certificateId,
        decision,
        note: notes[certificateId]?.trim() || undefined,
      });
      setRequests((prev) =>
        prev.map((r) =>
          r.id === certificateId
            ? {
                ...r,
                status: decision === "approved" ? "issued" : "rejected",
                reviewNote: notes[certificateId]?.trim() || null,
                issuedAt:
                  decision === "approved"
                    ? new Date().toLocaleDateString()
                    : null,
              }
            : r
        )
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update request.");
    } finally {
      setBusyId(null);
    }
  };

  if (requests.length === 0) {
    return (
      <div className="bg-card border border-border rounded-3xl p-10 text-center space-y-2">
        <Award className="w-10 h-10 text-primary mx-auto" />
        <h2 className="text-base font-bold text-foreground">
          No certificate requests yet
        </h2>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          When students complete your courses and request a certificate, their submissions will appear here for approval.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
          {error}
        </div>
      )}
      {requests.map((req) => (
        <div
          key={req.id}
          className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-2xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-foreground">
                {req.studentName}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  ({req.studentEmail})
                </span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Course: <strong className="text-foreground">{req.courseTitle}</strong> •
                Requested {req.requestedAt} • Grade:{" "}
                <strong className="text-foreground">{req.gradePercent}%</strong>
                {req.withDistinction ? " (Distinction)" : ""}
              </p>
              <p className="text-[11px] font-mono text-muted-foreground">
                Code: {req.verificationCode}
              </p>
            </div>
            {req.status === "issued" ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" /> Issued {req.issuedAt}
              </span>
            ) : req.status === "rejected" ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 border border-rose-200 text-rose-800">
                <XCircle className="w-3.5 h-3.5" /> Revision Requested
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 border border-amber-200 text-amber-900">
                <Clock className="w-3.5 h-3.5" /> Pending Approval
              </span>
            )}
          </div>

          {req.status === "pending_approval" && (
            <div className="pt-2 border-t border-border space-y-3">
              <input
                type="text"
                value={notes[req.id] ?? ""}
                onChange={(e) =>
                  setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                }
                placeholder="Optional feedback note for the student..."
                className="w-full px-3.5 py-2 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  isLoading={busyId === req.id}
                  onClick={() => handleDecision(req.id, "approved")}
                  className="gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve & Issue Certificate</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={busyId === req.id}
                  onClick={() => handleDecision(req.id, "rejected")}
                  className="gap-1.5 text-rose-700 border-rose-200 hover:bg-rose-50"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Request Revision</span>
                </Button>
              </div>
            </div>
          )}

          {req.status !== "pending_approval" && req.reviewNote && (
            <p className="text-xs text-muted-foreground bg-secondary/40 rounded-xl px-3 py-2">
              Note: {req.reviewNote}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
