import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/modules/auth/guards";
import { getAdminAccreditationById } from "@/modules/queries/admin";
import { AdminAccreditationDecision } from "@/components/admin/accreditation/admin-accreditation-decision";

export default async function AdminAccreditationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireRole(["admin"], "/admin/login");
  const row = await getAdminAccreditationById(id);
  if (!row) notFound();

  const { application, email } = row;

  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/admin/accreditation" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Queue
      </Link>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{application.fullName}</h1>
            <p className="text-xs text-muted-foreground">{email} • {application.phone}</p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-secondary border border-border capitalize">
            {application.status.replace("_", " ")}
          </span>
        </div>
        <p className="text-sm font-medium text-foreground">{application.headline}</p>
        <p className="text-sm text-muted-foreground leading-relaxed">{application.bio}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-border text-xs">
          <div>
            <span className="text-muted-foreground block">Primary Subject</span>
            <strong className="text-foreground">{application.primarySubject}</strong>
          </div>
          <div>
            <span className="text-muted-foreground block">Target Audience</span>
            <strong className="text-foreground">{application.targetAudience || "—"}</strong>
          </div>
        </div>
      </div>

      <AdminAccreditationDecision applicationId={application.id} />
    </div>
  );
}
