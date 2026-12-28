import crypto from "node:crypto";
import { desc, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";

export interface AuditEventInput {
  actorId: string | null;
  actorName: string;
  actorRole: string;
  actionType: string;
  targetEntity: string;
  targetId: string;
  summary: string;
}

export function computeAuditEntryHash(
  prevHash: string,
  payload: Omit<AuditEventInput, "actorName" | "actorRole">
): string {
  return crypto
    .createHash("sha256")
    .update(`${prevHash}|${JSON.stringify(payload)}`)
    .digest("hex");
}

export async function recordAuditLog(event: AuditEventInput): Promise<void> {
  const reqHeaders = await headers();
  const forwardedFor = reqHeaders.get("x-forwarded-for");
  const ipAddress =
    forwardedFor?.split(",")[0]?.trim() ||
    reqHeaders.get("x-real-ip") ||
    "unknown";

  await db.transaction(async (tx) => {
    // Serialize audit log appends so concurrent writes cannot fork the hash chain.
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext('audit_logs_chain'))`
    );

    const [latest] = await tx
      .select({ entryHash: auditLogs.entryHash })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .limit(1);

    const prevHash = latest?.entryHash ?? "0".repeat(64);
    const entryHash = computeAuditEntryHash(prevHash, {
      actorId: event.actorId,
      actionType: event.actionType,
      targetEntity: event.targetEntity,
      targetId: event.targetId,
      summary: event.summary,
    });

    await tx.insert(auditLogs).values({
      id: crypto.randomUUID(),
      actorId: event.actorId,
      actorName: event.actorName,
      actorRole: event.actorRole,
      actionType: event.actionType,
      targetEntity: event.targetEntity,
      targetId: event.targetId,
      summary: event.summary,
      prevHash,
      entryHash,
      ipAddress,
    });
  });
}
