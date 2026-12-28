import React from "react";
import { requireRole } from "@/modules/auth/guards";
import { getAdminPayouts } from "@/modules/queries/admin";
import { AdminPayoutsClient } from "@/components/admin/payouts/admin-payouts-client";

export default async function AdminPayoutsPage() {
  await requireRole(["admin"], "/admin/login");
  const rows = await getAdminPayouts();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Treasury &amp; Payouts
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Review and settle instructor royalty withdrawal requests.
        </p>
      </div>
      <AdminPayoutsClient
        rows={rows.map((r) => ({
          id: r.payout.id,
          instructorName: r.instructorName,
          instructorEmail: r.instructorEmail,
          amountEtb: r.payout.amountEtb,
          channel: r.payout.channel,
          status: r.payout.status,
          transactionRefId: r.payout.transactionRefId,
          requestedAt: r.payout.requestedAt.toLocaleDateString(),
        }))}
      />
    </div>
  );
}
