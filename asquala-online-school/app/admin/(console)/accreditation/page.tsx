import React from "react";
import Link from "next/link";
import { requireRole } from "@/modules/auth/guards";
import { getAdminAccreditations } from "@/modules/queries/admin";

export default async function AdminAccreditationPage() {
  await requireRole(["admin"], "/admin/login");
  const rows = await getAdminAccreditations();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Teacher Accreditation
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Review instructor applications and approve or request revisions.
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        {rows.length === 0 ? (
          <p className="p-8 text-center text-xs text-muted-foreground">No applications submitted yet.</p>
        ) : (
          <div className="divide-y divide-border/70">
            {rows.map(({ application, email }) => (
              <Link
                key={application.id}
                href={`/admin/accreditation/${application.id}`}
                className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-secondary/30 transition-colors"
              >
                <div>
                  <p className="font-bold text-sm text-foreground">{application.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    {email} • {application.primarySubject}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-secondary border border-border capitalize">
                  {application.status.replace("_", " ")}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
