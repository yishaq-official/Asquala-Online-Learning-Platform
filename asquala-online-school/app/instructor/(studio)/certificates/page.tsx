import React from "react";
import { Award } from "lucide-react";
import { requireRole } from "@/modules/auth/guards";
import { listCertificateRequests } from "@/modules/certificates/actions";
import { CertificateApprovalsClient } from "@/components/instructor/certificates/certificate-approvals-client";

export default async function InstructorCertificatesPage() {
  await requireRole(["instructor", "admin"], "/instructor/login");
  const requests = await listCertificateRequests();
  const pendingCount = requests.filter((r) => r.status === "pending_approval").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Certificate Approvals
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review student course completions and approve verified certificates.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-light border border-primary-border text-xs font-semibold text-primary w-fit">
          <Award className="w-4 h-4" />
          <span>{pendingCount} Pending</span>
        </div>
      </div>

      <CertificateApprovalsClient initialRequests={requests} />
    </div>
  );
}
