"use server";

import crypto from "node:crypto";
import { desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { courses, enrollments, payoutRequests, platformSettings } from "@/db/schema";
import { requireRole } from "@/modules/auth/guards";

const requestPayoutSchema = z.object({
  amountEtb: z.number().int().positive(),
  channel: z.enum(["telebirr", "cbe"]),
  telebirrPhone: z.string().trim().optional(),
  cbeAccountNumber: z.string().trim().optional(),
  cbeAccountName: z.string().trim().optional(),
  cbeBranch: z.string().trim().optional(),
  notes: z.string().trim().max(500).optional(),
});

export async function getInstructorEarnings() {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");

  const [earned] = await db
    .select({
      totalRoyaltyEtb: sql<number>`coalesce(sum(${enrollments.instructorRoyaltyEtb}), 0)::int`,
    })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(eq(courses.instructorId, session.user.id));

  const requests = await db
    .select()
    .from(payoutRequests)
    .where(eq(payoutRequests.instructorId, session.user.id))
    .orderBy(desc(payoutRequests.requestedAt));

  const reservedOrSettled = requests
    .filter((r) => r.status === "pending" || r.status === "settled")
    .reduce((sum, r) => sum + r.amountEtb, 0);

  return {
    totalEarnedEtb: earned?.totalRoyaltyEtb ?? 0,
    availableBalanceEtb: Math.max(0, (earned?.totalRoyaltyEtb ?? 0) - reservedOrSettled),
    requests,
  };
}

export async function requestInstructorPayout(
  input: z.input<typeof requestPayoutSchema>
) {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const parsed = requestPayoutSchema.parse(input);

  const created = await db.transaction(async (tx) => {
    // Serialize payout checks and inserts per instructor to prevent balance overdraft races.
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${session.user.id}))`
    );

    const [policy] = await tx
      .select()
      .from(platformSettings)
      .where(eq(platformSettings.id, "default"))
      .limit(1);

    const minWithdrawal = policy?.minimumWithdrawalEtb ?? 500;
    if (parsed.amountEtb < minWithdrawal) {
      throw new Error(`Minimum withdrawal amount is ${minWithdrawal} ETB.`);
    }

    const [earned] = await tx
      .select({
        totalRoyaltyEtb: sql<number>`coalesce(sum(${enrollments.instructorRoyaltyEtb}), 0)::int`,
      })
      .from(enrollments)
      .innerJoin(courses, eq(enrollments.courseId, courses.id))
      .where(eq(courses.instructorId, session.user.id));

    const requests = await tx
      .select({
        amountEtb: payoutRequests.amountEtb,
        status: payoutRequests.status,
      })
      .from(payoutRequests)
      .where(eq(payoutRequests.instructorId, session.user.id));

    const reservedOrSettled = requests
      .filter((r) => r.status === "pending" || r.status === "settled")
      .reduce((sum, r) => sum + r.amountEtb, 0);

    const availableBalanceEtb = Math.max(
      0,
      (earned?.totalRoyaltyEtb ?? 0) - reservedOrSettled
    );
    if (parsed.amountEtb > availableBalanceEtb) {
      throw new Error("Insufficient available royalty balance.");
    }

    const [row] = await tx
      .insert(payoutRequests)
      .values({
        id: `pay-${crypto.randomUUID()}`,
        instructorId: session.user.id,
        amountEtb: parsed.amountEtb,
        channel: parsed.channel,
        accountDetails: {
          telebirrPhone: parsed.telebirrPhone,
          cbeAccountNumber: parsed.cbeAccountNumber,
          cbeAccountName: parsed.cbeAccountName,
          cbeBranch: parsed.cbeBranch,
        },
        status: "pending",
        notes: parsed.notes,
      })
      .returning();

    return row;
  });

  revalidatePath("/instructor/earnings");
  revalidatePath("/admin/payouts");
  return created;
}
