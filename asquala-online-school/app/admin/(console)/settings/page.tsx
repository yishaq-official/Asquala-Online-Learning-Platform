import React from "react";
import { requireRole } from "@/modules/auth/guards";
import { getAdminSettings } from "@/modules/queries/admin";
import { AdminSettingsClient } from "@/components/admin/settings/admin-settings-client";

export default async function AdminSettingsPage() {
  await requireRole(["admin"], "/admin/login");
  const { categories, policy, auditLogs } = await getAdminSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          System &amp; Governance
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage categories, revenue split rules, and audit history.
        </p>
      </div>
      <AdminSettingsClient
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          isActive: c.isActive,
          courseCount: c.courseCount,
        }))}
        policy={policy}
        auditLogs={auditLogs.map((l) => ({
          id: l.id,
          actorName: l.actorName,
          actionType: l.actionType,
          summary: l.summary,
          createdAt: l.createdAt.toLocaleString(),
        }))}
      />
    </div>
  );
}
