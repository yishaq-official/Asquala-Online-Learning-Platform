"use server";

import crypto from "node:crypto";
import { desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  auditLogs,
  categories,
  courses,
  enrollments,
  instructorApplications,
  payoutRequests,
  platformSettings,
  session as sessionTable,
  user,
} from "@/db/schema";
import { requireRole } from "@/modules/auth/guards";
import { recordAuditLog } from "@/modules/audit/server";
import { createNotification } from "@/modules/notifications/server";

const reviewAppSchema = z.object({
  applicationId: z.string().min(1),
  decision: z.enum(["approved", "action_required", "rejected"]),
  notes: z.string().trim().min(3).max(2000),
});

const reviewCourseSchema = z.object({
  courseId: z.string().min(1),
  decision: z.enum(["published", "revision_requested", "rejected", "in_audit"]),
  notes: z.string().trim().min(3).max(2000),
});

const settlePayoutSchema = z.object({
  payoutId: z.string().min(1),
  transactionRefId: z.string().trim().min(3).max(120),
  notes: z.string().trim().max(1000).optional(),
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).default(""),
  iconName: z.string().trim().max(40).default("BookOpen"),
  popularTags: z.array(z.string().trim().min(1).max(30)).max(12).default([]),
});

const revenuePolicySchema = z
  .object({
    instructorRoyaltyPercent: z.number().int().min(1).max(99),
    platformTakeRatePercent: z.number().int().min(1).max(99),
    minimumWithdrawalEtb: z.number().int().min(100).max(50000),
    payoutSchedule: z.enum(["instant", "weekly", "monthly"]),
    telebirrFeeCoveredByPlatform: z.boolean(),
  })
  .refine(
    (d) => d.instructorRoyaltyPercent + d.platformTakeRatePercent === 100,
    "Instructor royalty and platform take rate must sum to 100%."
  );

export async function getAdminDashboardOverview() {
  await requireRole(["admin"], "/admin/login");

  const [[userStats], [revenueStats], [pendingApps], [pendingCourses], [pendingPayouts]] =
    await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(user),
      db
        .select({
          grossGmv: sql<number>`coalesce(sum(${enrollments.amountPaidEtb}), 0)::int`,
          platformRevenue: sql<number>`coalesce(sum(${enrollments.platformFeeEtb}), 0)::int`,
        })
        .from(enrollments),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(instructorApplications)
        .where(eq(instructorApplications.status, "under_review")),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(courses)
        .where(eq(courses.status, "pending_review")),
      db
        .select({
          count: sql<number>`count(*)::int`,
          totalEtb: sql<number>`coalesce(sum(${payoutRequests.amountEtb}), 0)::int`,
        })
        .from(payoutRequests)
        .where(eq(payoutRequests.status, "pending")),
    ]);

  return {
    totalUsers: userStats?.count ?? 0,
    grossGmv: revenueStats?.grossGmv ?? 0,
    platformRevenue: revenueStats?.platformRevenue ?? 0,
    pendingAccreditations: pendingApps?.count ?? 0,
    pendingCourseReviews: pendingCourses?.count ?? 0,
    pendingPayoutCount: pendingPayouts?.count ?? 0,
    pendingPayoutEtb: pendingPayouts?.totalEtb ?? 0,
  };
}

export async function reviewInstructorApplication(
  input: z.input<typeof reviewAppSchema>
) {
  const session = await requireRole(["admin"], "/admin/login");
  const parsed = reviewAppSchema.parse(input);

  const [application] = await db
    .select()
    .from(instructorApplications)
    .where(eq(instructorApplications.id, parsed.applicationId))
    .limit(1);
  if (!application) throw new Error("Application not found.");

  await db.transaction(async (tx) => {
    await tx
      .update(instructorApplications)
      .set({
        status: parsed.decision,
        reviewNotes: parsed.notes,
        reviewedAt: new Date(),
        reviewedBy: session.user.id,
        updatedAt: new Date(),
      })
      .where(eq(instructorApplications.id, parsed.applicationId));

    // Promote user role to instructor server-side only upon board approval.
    if (parsed.decision === "approved") {
      await tx
        .update(user)
        .set({ role: "instructor", updatedAt: new Date() })
        .where(eq(user.id, application.userId));
    }
  });

  await recordAuditLog({
    actorId: session.user.id,
    actorName: session.user.name,
    actorRole: session.user.role ?? "admin",
    actionType:
      parsed.decision === "approved"
        ? "accreditation_approved"
        : parsed.decision === "rejected"
          ? "accreditation_rejected"
          : "accreditation_revision",
    targetEntity: "instructor_application",
    targetId: application.id,
    summary: `Marked application for ${application.fullName} as ${parsed.decision}.`,
  });

  await createNotification({
    userId: application.userId,
    title:
      parsed.decision === "approved"
        ? "Instructor Application Approved"
        : "Instructor Application Update",
    body: parsed.notes,
    type: "admin",
    href:
      parsed.decision === "approved"
        ? "/instructor/dashboard"
        : "/instructor/application-status",
  });

  revalidatePath("/admin/accreditation");
  revalidatePath(`/admin/accreditation/${application.id}`);
  revalidatePath("/admin/dashboard");
  return { ok: true };
}

export async function reviewCourseSubmission(
  input: z.input<typeof reviewCourseSchema>
) {
  const session = await requireRole(["admin"], "/admin/login");
  const parsed = reviewCourseSchema.parse(input);

  const [course] = await db
    .select()
    .from(courses)
    .where(eq(courses.id, parsed.courseId))
    .limit(1);
  if (!course) throw new Error("Course not found.");

  await db
    .update(courses)
    .set({
      status: parsed.decision,
      statusNote: parsed.notes,
      ...(parsed.decision === "published" ? { publishedAt: new Date() } : {}),
      updatedAt: new Date(),
    })
    .where(eq(courses.id, parsed.courseId));

  await recordAuditLog({
    actorId: session.user.id,
    actorName: session.user.name,
    actorRole: session.user.role ?? "admin",
    actionType:
      parsed.decision === "published" ? "course_published" : "course_revision",
    targetEntity: "course",
    targetId: course.id,
    summary: `Updated course "${course.title}" status to ${parsed.decision}.`,
  });

  await createNotification({
    userId: course.instructorId,
    title:
      parsed.decision === "published"
        ? "Course Published!"
        : `Course Review Update: ${course.title}`,
    body: parsed.notes,
    type: "admin",
    href: "/instructor/courses",
  });

  revalidatePath("/admin/courses");
  revalidatePath("/student/explore");
  revalidatePath("/admin/dashboard");
  return { ok: true };
}

export async function settlePayoutRequest(
  input: z.input<typeof settlePayoutSchema>
) {
  const session = await requireRole(["admin"], "/admin/login");
  const parsed = settlePayoutSchema.parse(input);

  const [payout] = await db
    .select()
    .from(payoutRequests)
    .where(eq(payoutRequests.id, parsed.payoutId))
    .limit(1);
  if (!payout) throw new Error("Payout request not found.");
  if (payout.status === "settled") {
    throw new Error("This payout request has already been settled.");
  }

  await db
    .update(payoutRequests)
    .set({
      status: "settled",
      transactionRefId: parsed.transactionRefId,
      notes: parsed.notes ?? payout.notes,
      settledAt: new Date(),
      settledBy: session.user.id,
    })
    .where(eq(payoutRequests.id, parsed.payoutId));

  await recordAuditLog({
    actorId: session.user.id,
    actorName: session.user.name,
    actorRole: session.user.role ?? "admin",
    actionType: "payout_settled",
    targetEntity: "payout_request",
    targetId: payout.id,
    summary: `Settled ${payout.amountEtb} ETB payout (${payout.channel}) ref ${parsed.transactionRefId}.`,
  });

  await createNotification({
    userId: payout.instructorId,
    title: "Payout Settled",
    body: `${payout.amountEtb} ETB payout settled via ${payout.channel} (ref ${parsed.transactionRefId}).`,
    type: "admin",
    href: "/instructor/earnings",
  });

  revalidatePath("/admin/payouts");
  revalidatePath("/admin/dashboard");
  return { ok: true };
}

export async function toggleUserSuspension(targetUserId: string) {
  const session = await requireRole(["admin"], "/admin/login");
  if (targetUserId === session.user.id) {
    throw new Error("You cannot suspend your own administrator account.");
  }

  const [target] = await db
    .select()
    .from(user)
    .where(eq(user.id, targetUserId))
    .limit(1);
  if (!target) throw new Error("User not found.");

  const nextStatus = target.status === "suspended" ? "active" : "suspended";
  await db.transaction(async (tx) => {
    await tx
      .update(user)
      .set({ status: nextStatus, updatedAt: new Date() })
      .where(eq(user.id, targetUserId));

    if (nextStatus === "suspended") {
      await tx
        .delete(sessionTable)
        .where(eq(sessionTable.userId, targetUserId));
    }
  });

  await recordAuditLog({
    actorId: session.user.id,
    actorName: session.user.name,
    actorRole: session.user.role ?? "admin",
    actionType:
      nextStatus === "suspended" ? "user_suspended" : "user_reactivated",
    targetEntity: "user",
    targetId: targetUserId,
    summary: `Changed account status for ${target.email} to ${nextStatus}.`,
  });

  revalidatePath("/admin/users");
  return { status: nextStatus };
}

export async function updateUserRole(
  targetUserId: string,
  newRole: "student" | "instructor" | "admin"
) {
  const session = await requireRole(["admin"], "/admin/login");
  const validRole = z.enum(["student", "instructor", "admin"]).parse(newRole);

  if (targetUserId === session.user.id && validRole !== "admin") {
    throw new Error("You cannot remove your own administrator role.");
  }

  const [target] = await db
    .select()
    .from(user)
    .where(eq(user.id, targetUserId))
    .limit(1);
  if (!target) throw new Error("User not found.");

  await db
    .update(user)
    .set({ role: validRole, updatedAt: new Date() })
    .where(eq(user.id, targetUserId));

  await recordAuditLog({
    actorId: session.user.id,
    actorName: session.user.name,
    actorRole: session.user.role ?? "admin",
    actionType: "policy_updated",
    targetEntity: "user",
    targetId: targetUserId,
    summary: `Updated role for ${target.email} from ${target.role} to ${validRole}.`,
  });

  revalidatePath("/admin/users");
  return { role: validRole };
}

export async function createCategory(input: z.input<typeof categorySchema>) {
  const session = await requireRole(["admin"], "/admin/login");
  const parsed = categorySchema.parse(input);
  const slug = parsed.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const [created] = await db
    .insert(categories)
    .values({
      id: `cat-${crypto.randomUUID()}`,
      name: parsed.name,
      slug,
      description: parsed.description,
      iconName: parsed.iconName,
      popularTags: parsed.popularTags,
      isActive: true,
    })
    .returning();

  await recordAuditLog({
    actorId: session.user.id,
    actorName: session.user.name,
    actorRole: session.user.role ?? "admin",
    actionType: "category_created",
    targetEntity: "category",
    targetId: created.id,
    summary: `Created category "${created.name}".`,
  });

  revalidatePath("/admin/settings");
  return created;
}

export async function toggleCategoryActive(categoryId: string) {
  await requireRole(["admin"], "/admin/login");
  const [cat] = await db
    .select()
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);
  if (!cat) throw new Error("Category not found.");

  const [updated] = await db
    .update(categories)
    .set({ isActive: !cat.isActive })
    .where(eq(categories.id, categoryId))
    .returning();

  revalidatePath("/admin/settings");
  return updated;
}

export async function updatePlatformRevenuePolicy(
  input: z.input<typeof revenuePolicySchema>
) {
  const session = await requireRole(["admin"], "/admin/login");
  const parsed = revenuePolicySchema.parse(input);

  await db
    .insert(platformSettings)
    .values({
      id: "default",
      ...parsed,
      updatedBy: session.user.id,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: platformSettings.id,
      set: {
        ...parsed,
        updatedBy: session.user.id,
        updatedAt: new Date(),
      },
    });

  await recordAuditLog({
    actorId: session.user.id,
    actorName: session.user.name,
    actorRole: session.user.role ?? "admin",
    actionType: "policy_updated",
    targetEntity: "platform_settings",
    targetId: "default",
    summary: `Updated revenue split to ${parsed.instructorRoyaltyPercent}/${parsed.platformTakeRatePercent} (min withdrawal ${parsed.minimumWithdrawalEtb} ETB).`,
  });

  revalidatePath("/admin/settings");
  return { ok: true };
}

export async function listSecurityAuditLogs(limit = 50) {
  await requireRole(["admin"], "/admin/login");
  return db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(Math.min(Math.max(limit, 1), 200));
}
