import React from "react";
import { Coins, Clock, CheckCircle2, Wallet } from "lucide-react";
import { StudioKpiCard } from "@/components/instructor/dashboard/studio-kpi-card";
import { requireRole } from "@/modules/auth/guards";
import { getInstructorPayouts } from "@/modules/queries/instructor";

export default async function InstructorEarningsPage() {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const data = await getInstructorPayouts(session.user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Earnings &amp; Payouts
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Live royalty balances and payout history calculated from enrollments.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StudioKpiCard title="Total Earned" value={`ETB ${data.totalEarnedEtb.toLocaleString()}`} icon={Coins} />
        <StudioKpiCard title="Available Balance" value={`ETB ${data.availableBalanceEtb.toLocaleString()}`} icon={Wallet} />
        <StudioKpiCard title="Pending Payouts" value={`ETB ${data.pendingEtb.toLocaleString()}`} icon={Clock} />
        <StudioKpiCard title="Settled" value={`ETB ${data.withdrawnEtb.toLocaleString()}`} icon={CheckCircle2} />
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-foreground">Payout History</h2>
        {data.requests.length === 0 ? (
          <p className="text-xs text-muted-foreground">No payout requests yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Channel</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {data.requests.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-4">{r.requestedAt}</td>
                    <td className="py-3 pr-4 uppercase">{r.channel}</td>
                    <td className="py-3 pr-4 font-semibold">ETB {r.amountEtb.toLocaleString()}</td>
                    <td className="py-3 pr-4 capitalize">{r.status}</td>
                    <td className="py-3 font-mono text-muted-foreground">{r.transactionRefId || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
