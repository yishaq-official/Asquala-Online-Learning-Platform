"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { settlePayoutRequest } from "@/modules/admin/actions";

interface PayoutRow {
  id: string;
  instructorName: string;
  instructorEmail: string;
  amountEtb: number;
  channel: string;
  status: string;
  transactionRefId: string | null;
  requestedAt: string;
}

export function AdminPayoutsClient({ rows }: { rows: PayoutRow[] }) {
  const router = useRouter();
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const settle = async (id: string) => {
    const ref = (refs[id] || "").trim();
    if (ref.length < 3) {
      setMsg("Enter a transaction reference ID (at least 3 characters).");
      return;
    }
    setBusyId(id);
    setMsg(null);
    try {
      await settlePayoutRequest({ payoutId: id, transactionRefId: ref });
      setMsg("Payout marked as settled.");
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed to settle payout.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {msg && <p className="text-xs font-semibold text-primary">{msg}</p>}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        {rows.length === 0 ? (
          <p className="p-8 text-center text-xs text-muted-foreground">No payout requests yet.</p>
        ) : (
          <div className="divide-y divide-border/70">
            {rows.map((r) => (
              <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs space-y-1">
                  <p className="font-bold text-sm text-foreground">{r.instructorName}</p>
                  <p className="text-muted-foreground">
                    {r.instructorEmail} • <span className="uppercase">{r.channel}</span> • {r.requestedAt}
                  </p>
                  <p className="font-semibold text-primary">
                    ETB {r.amountEtb.toLocaleString()} —{" "}
                    <span className="capitalize text-foreground">{r.status}</span>
                  </p>
                </div>
                {r.status === "pending" ? (
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Ref ID"
                      value={refs[r.id] || ""}
                      onChange={(e) =>
                        setRefs((prev) => ({ ...prev, [r.id]: e.target.value }))
                      }
                      className="w-40 text-xs"
                    />
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      isLoading={busyId === r.id}
                      onClick={() => settle(r.id)}
                    >
                      Settle
                    </Button>
                  </div>
                ) : (
                  <span className="text-xs font-mono text-muted-foreground">
                    Ref: {r.transactionRefId || "—"}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
