import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck, Award, ArrowLeft } from "lucide-react";
import { verifyCertificateByCode } from "@/modules/learning/actions";

export default async function CertificateVerificationPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const record = await verifyCertificateByCode(code);

  if (!record) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-xl bg-card border border-border rounded-3xl p-6 sm:p-10 shadow-sm space-y-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-primary-light border border-primary-border text-primary flex items-center justify-center mx-auto">
          <Award className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verified Asquala Credential</span>
          </div>
          <h1 className="text-2xl font-bold text-foreground pt-2">
            {record.studentName}
          </h1>
          <p className="text-sm text-muted-foreground">
            successfully completed{" "}
            <strong className="text-foreground">{record.courseTitle}</strong>
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 text-left bg-secondary/40 border border-border rounded-2xl p-4 text-xs">
          <div>
            <span className="text-muted-foreground block">Verification Code</span>
            <span className="font-mono font-bold text-foreground">
              {record.certificate.verificationCode}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block">Issued On</span>
            <span className="font-semibold text-foreground">
              {record.certificate.issuedAt
                ? new Date(record.certificate.issuedAt).toLocaleDateString()
                : "—"}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block">Grade</span>
            <span className="font-semibold text-foreground">
              {record.certificate.gradePercent}%
              {record.certificate.withDistinction ? " (Distinction)" : ""}
            </span>
          </div>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Asquala Home</span>
        </Link>
      </div>
    </div>
  );
}
