"use server";

import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { requireSession } from "@/modules/auth/guards";

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: string;
  href: string | null;
  isRead: boolean;
  createdAt: string;
}

export async function listMyNotifications(limit = 20): Promise<{
  items: NotificationItem[];
  unreadCount: number;
}> {
  const session = await requireSession("/login");
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 50);

  const [rows, [unread]] = await Promise.all([
    db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, session.user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(safeLimit),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, session.user.id),
          eq(notifications.isRead, false)
        )
      ),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      type: row.type,
      href: row.href,
      isRead: row.isRead,
      createdAt: row.createdAt.toISOString(),
    })),
    unreadCount: unread?.count ?? 0,
  };
}

export async function markNotificationRead(notificationId: string) {
  const session = await requireSession("/login");
  const id = z.string().min(1).parse(notificationId);

  await db
    .update(notifications)
    .set({ isRead: true })
    .where(
      and(eq(notifications.id, id), eq(notifications.userId, session.user.id))
    );

  return { ok: true };
}

export async function markAllNotificationsRead() {
  const session = await requireSession("/login");

  await db
    .update(notifications)
    .set({ isRead: true })
    .where(
      and(
        eq(notifications.userId, session.user.id),
        eq(notifications.isRead, false)
      )
    );

  return { ok: true };
}
