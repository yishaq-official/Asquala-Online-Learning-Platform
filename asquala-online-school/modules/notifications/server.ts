import crypto from "node:crypto";
import { db } from "@/db";
import { notifications } from "@/db/schema";

export type NotificationType =
  | "info"
  | "certificate_request"
  | "certificate_approved"
  | "certificate_rejected"
  | "course_completed"
  | "qa"
  | "announcement"
  | "admin";

export interface CreateNotificationInput {
  userId: string;
  title: string;
  body: string;
  type?: NotificationType;
  href?: string | null;
}

export async function createNotification(
  input: CreateNotificationInput
): Promise<void> {
  await db.insert(notifications).values({
    id: `ntf-${crypto.randomUUID()}`,
    userId: input.userId,
    title: input.title,
    body: input.body,
    type: input.type ?? "info",
    href: input.href ?? null,
    isRead: false,
  });
}

export async function createBulkNotifications(
  inputs: CreateNotificationInput[]
): Promise<void> {
  if (inputs.length === 0) return;
  await db.insert(notifications).values(
    inputs.map((input) => ({
      id: `ntf-${crypto.randomUUID()}`,
      userId: input.userId,
      title: input.title,
      body: input.body,
      type: input.type ?? "info",
      href: input.href ?? null,
      isRead: false,
    }))
  );
}
