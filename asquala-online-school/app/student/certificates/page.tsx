import * as React from "react";
import Link from "next/link";
import { Award, ShieldCheck, ExternalLink, Compass, Clock, XCircle } from "lucide-react";
import { requireSession } from "@/modules/auth/guards";
import { getStudentCertificates } from "@/modules/queries/student";
import { RequestCertificateButton } from "@/components/student/course-hub/request-certificate-button";

export default async function StudentCertificatesPage() {
  const session = await requireSession("/login");
  const allCertificates = await getStudentCertificates(session.user.id);
  const issued = allCertificates.filter((c) => c.status === "issued" || !c.status);
  const pendingOrRejected = allCertificates.filter(
    (c) => c.status === "pending_approval" || c.status === "rejected"
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            My Certificates
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track instructor approval requests and view verified credentials for completed courses.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {pendingOrRejected.length > 0 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
              <Clock className="w-3.5 h-3.5" />
              <span>{pendingOrRejected.length} Pending</span>
            </div>
          )}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-light border border-primary-border text-xs font-semibold text-primary w-fit">
            <Award className="w-4 h-4" />
            <span>{issued.length} Issued</span>
          </div>
        </div>
      </div>

      {pendingOrRejected.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-foreground">Approval Requests</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingOrRejected.map((cert) => (
              <div
                key={cert.id}
                className="bg-card border border-border rounded-2xl p-5 space-y-3 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-foreground">
                      {cert.courseTitle}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Instructor: {cert.instructorName} • Requested {cert.requestedDate}
                    </p>
                  </div>
                  {cert.status === "pending_approval" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 border border-amber-200 text-amber-900 shrink-0">
                      <Clock className="w-3 h-3" /> Pending Approval
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 border border-rose-200 text-rose-800 shrink-0">
                      <XCircle className="w-3 h-3" /> Revision Needed
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Current Grade: <strong className="text-foreground">{cert.gradePercentage}%</strong>
                </p>
                {cert.status === "rejected" && cert.courseId && (
                  <RequestCertificateButton
                    courseId={cert.courseId}
                    initialStatus="rejected"
                    reviewNote={cert.reviewNote}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {issued.length === 0 && pendingOrRejected.length === 0 ? (
        <div className="bg-card border border-border rounded-3xl p-10 text-center space-y-3">
          <Award className="w-10 h-10 text-primary mx-auto" />
          <h2 className="text-lg font-bold text-foreground">
            No certificates earned yet
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Complete all lessons in an enrolled course and request approval from your instructor to receive a verified certificate.
          </p>
          <Link
            href="/student/explore"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover transition-colors mt-2"
          >
            <Compass className="w-4 h-4" />
            <span>Explore Courses</span>
          </Link>
        </div>
      ) : issued.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-foreground">Issued Certificates</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {issued.map((cert) => (
              <div
                key={cert.id}
                className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-primary-light border border-primary-border text-primary flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-secondary border border-border text-foreground">
                    {cert.verificationCode}
                  </span>
                </div>
                <div className="space-y-1">
                  <h3 className="font-bold text-base text-foreground">
                    {cert.courseTitle}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Awarded to <strong className="text-foreground">{cert.studentName}</strong>
                    {cert.issueDate ? ` • ${cert.issueDate}` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Instructor: {cert.instructorName}
                  </p>
                </div>
                <div className="pt-2 border-t border-border flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-700">
                    Grade: {cert.gradePercentage}%
                    {cert.withDistinction ? " (Distinction)" : ""}
                  </span>
                  <Link
                    href={`/certificates/${cert.verificationCode}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <span>Verify</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
