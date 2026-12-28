import crypto from "node:crypto";
import { desc } from "drizzle-orm";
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

  const [latest] = await db
    .select({ entryHash: auditLogs.entryHash })
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(1);

  const prevHash = latest?.entryHash ?? "0".repeat(64);
  const entryHash = computeAuditEntryHash(prevHash, {
    actorId: event.actorId,
    actionType: event.actionType,
    targetEntity: event.targetEntity,
    targetId: event.targetId,
    summary: event.summary,
  });

  await db.insert(auditLogs).values({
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
}
