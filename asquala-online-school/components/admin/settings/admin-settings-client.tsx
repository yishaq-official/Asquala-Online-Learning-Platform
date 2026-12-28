"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createCategory,
  toggleCategoryActive,
  updatePlatformRevenuePolicy,
} from "@/modules/admin/actions";

export function AdminSettingsClient({
  categories,
  policy,
  auditLogs,
}: {
  categories: {
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
    courseCount: number;
  }[];
  policy: {
    instructorRoyaltyPercent: number;
    platformTakeRatePercent: number;
    minimumWithdrawalEtb: number;
    payoutSchedule: string;
    telebirrFeeCoveredByPlatform: boolean;
  };
  auditLogs: {
    id: string;
    actorName: string;
    actionType: string;
    summary: string;
    createdAt: string;
  }[];
}) {
  const router = useRouter();
  const [newCat, setNewCat] = useState("");
  const [royalty, setRoyalty] = useState(policy.instructorRoyaltyPercent);
  const [minWithdrawal, setMinWithdrawal] = useState(policy.minimumWithdrawalEtb);
  const [schedule, setSchedule] = useState<"instant" | "weekly" | "monthly">(
    policy.payoutSchedule === "instant" || policy.payoutSchedule === "weekly"
      ? policy.payoutSchedule
      : "monthly"
  );
  const [msg, setMsg] = useState<string | null>(null);

  const handleAddCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCat.trim()) return;
    setMsg(null);
    await createCategory({ name: newCat.trim() });
    setNewCat("");
    setMsg("Category added.");
    router.refresh();
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const inst = Math.min(99, Math.max(1, Number(royalty)));
    await updatePlatformRevenuePolicy({
      instructorRoyaltyPercent: inst,
      platformTakeRatePercent: 100 - inst,
      minimumWithdrawalEtb: Math.max(100, Number(minWithdrawal)),
      payoutSchedule: schedule,
      telebirrFeeCoveredByPlatform: policy.telebirrFeeCoveredByPlatform,
    });
    setMsg("Revenue policy updated.");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {msg && <p className="text-xs font-semibold text-primary">{msg}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-foreground">Categories</h2>
          <form onSubmit={handleAddCat} className="flex gap-2">
            <Input
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              placeholder="New category name"
              required
            />
            <Button type="submit" variant="primary" size="sm">Add</Button>
          </form>
          <div className="divide-y divide-border/70">
            {categories.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-foreground">{c.name}</span>{" "}
                  <span className="text-muted-foreground">({c.courseCount} courses)</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await toggleCategoryActive(c.id);
                    router.refresh();
                  }}
                >
                  {c.isActive ? "Active" : "Disabled"}
                </Button>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleSavePolicy} className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-foreground">Revenue Policy</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="royalty">Instructor Share (%)</Label>
              <Input
                id="royalty"
                type="number"
                min={1}
                max={99}
                value={royalty}
                onChange={(e) => setRoyalty(Number(e.target.value))}
              />
              <p className="text-[11px] text-muted-foreground">
                Platform share: {100 - Math.min(99, Math.max(1, Number(royalty)))}%
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="min-w">Min Withdrawal (ETB)</Label>
              <Input
                id="min-w"
                type="number"
                min={100}
                value={minWithdrawal}
                onChange={(e) => setMinWithdrawal(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payout-sched">Schedule</Label>
            <select
              id="payout-sched"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value as typeof schedule)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="instant">Instant</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <Button type="submit" variant="primary" size="sm">Save Policy</Button>
        </form>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-foreground">Audit History</h2>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-muted-foreground">No entries recorded yet.</p>
        ) : (
          <div className="divide-y divide-border/70">
            {auditLogs.map((l) => (
              <div key={l.id} className="py-3 text-xs space-y-0.5">
                <p className="font-semibold text-foreground">{l.summary}</p>
                <p className="text-muted-foreground">
                  {l.actorName} • {l.actionType} • {l.createdAt}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
