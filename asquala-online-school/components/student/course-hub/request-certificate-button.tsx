"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, CheckCircle2, Clock, ExternalLink, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requestCourseCertificate } from "@/modules/learning/actions";
import type { CertificateStatus } from "@/types/student";

export function RequestCertificateButton({
  courseId,
  initialStatus,
  verificationCode,
  reviewNote,
  disabled = false,
  label = "Finish Course & Request Certificate",
}: {
  courseId: string;
  initialStatus: CertificateStatus | null;
  verificationCode?: string | null;
  reviewNote?: string | null;
  disabled?: boolean;
  label?: string;
}) {
  const router = useRouter();
  const [submittedStatus, setSubmittedStatus] =
    React.useState<CertificateStatus | null>(null);
  const [submittedCode, setSubmittedCode] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const status = submittedStatus ?? initialStatus;
  const code = submittedCode ?? verificationCode ?? null;

  const handleRequest = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await requestCourseCertificate(courseId);
      setSubmittedStatus(res.status);
      setSubmittedCode(res.verificationCode);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not submit certificate request."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (status === "issued" && code) {
    return (
      <Link
        href={`/certificates/${code}`}
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors"
      >
        <CheckCircle2 className="w-4 h-4" />
        <span>View Issued Certificate</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </Link>
    );
  }

  if (status === "pending_approval") {
    return (
      <Link
        href="/student/certificates"
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100 transition-colors"
      >
        <Clock className="w-4 h-4 text-amber-700" />
        <span>Awaiting Instructor Approval</span>
      </Link>
    );
  }

  return (
    <div className="space-y-1.5">
      {status === "rejected" && reviewNote && (
        <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
          Instructor note: {reviewNote}
        </p>
      )}
      <Button
        type="button"
        variant="primary"
        size="sm"
        disabled={disabled}
        isLoading={isSubmitting}
        onClick={handleRequest}
        className="gap-1.5"
      >
        {status === "rejected" ? (
          <RotateCcw className="w-4 h-4" />
        ) : (
          <Award className="w-4 h-4" />
        )}
        <span>{status === "rejected" ? "Resubmit Certificate Request" : label}</span>
      </Button>
      {error && <p className="text-[11px] text-rose-600">{error}</p>}
    </div>
  );
}
