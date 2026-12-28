import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  auditLogs,
  categories,
  courseModules,
  courses,
  enrollments,
  instructorApplications,
  lessons,
  payoutRequests,
  platformSettings,
  user,
} from "@/db/schema";

export async function getAdminOverviewData() {
  const [allUsers, allEnrollments, allApps, allCourses, allPayouts, recentLogs] =
    await Promise.all([
      db.select({ id: user.id, name: user.name, email: user.email, role: user.role, status: user.status, createdAt: user.createdAt }).from(user),
      db.select().from(enrollments),
      db.select().from(instructorApplications).orderBy(desc(instructorApplications.submittedAt)),
      db.select({
        course: courses,
        instructorName: user.name,
        categoryName: categories.name,
      })
        .from(courses)
        .innerJoin(user, eq(courses.instructorId, user.id))
        .leftJoin(categories, eq(courses.categoryId, categories.id))
        .orderBy(desc(courses.updatedAt)),
      db.select({
        payout: payoutRequests,
        instructorName: user.name,
        instructorEmail: user.email,
      })
        .from(payoutRequests)
        .innerJoin(user, eq(payoutRequests.instructorId, user.id))
        .orderBy(desc(payoutRequests.requestedAt)),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(10),
    ]);

  const grossGmv = allEnrollments.reduce((s, e) => s + e.amountPaidEtb, 0);
  const platformTakeRateRevenue = allEnrollments.reduce((s, e) => s + e.platformFeeEtb, 0);
  const activeLearners = allUsers.filter((u) => u.role === "student").length;
  const accreditedTeachers = allUsers.filter((u) => u.role === "instructor").length;
  const pendingApps = allApps.filter((a) => a.status === "under_review" || a.status === "pending");
  const pendingCourses = allCourses.filter((c) => c.course.status === "pending_review" || c.course.status === "in_audit");
  const pendingPayouts = allPayouts.filter((p) => p.payout.status === "pending");

  return {
    kpis: {
      grossGmv,
      platformTakeRateRevenue,
      activeLearners,
      accreditedTeachers,
      pendingAccreditationsCount: pendingApps.length,
      pendingCourseReviewsCount: pendingCourses.length,
      pendingPayoutsCount: pendingPayouts.length,
      pendingPayoutsEtb: pendingPayouts.reduce((s, p) => s + p.payout.amountEtb, 0),
    },
    pendingApps,
    pendingCourses,
    pendingPayouts,
    recentLogs,
  };
}

export async function getAdminAccreditations() {
  const rows = await db
    .select({
      application: instructorApplications,
      email: user.email,
    })
    .from(instructorApplications)
    .innerJoin(user, eq(instructorApplications.userId, user.id))
    .orderBy(desc(instructorApplications.submittedAt));

  return rows;
}

export async function getAdminAccreditationById(id: string) {
  const [row] = await db
    .select({
      application: instructorApplications,
      email: user.email,
    })
    .from(instructorApplications)
    .innerJoin(user, eq(instructorApplications.userId, user.id))
    .where(eq(instructorApplications.id, id))
    .limit(1);
  return row ?? null;
}

export async function getAdminCourses() {
  const rows = await db
    .select({
      course: courses,
      instructorName: user.name,
      instructorEmail: user.email,
      categoryName: categories.name,
    })
    .from(courses)
    .innerJoin(user, eq(courses.instructorId, user.id))
    .leftJoin(categories, eq(courses.categoryId, categories.id))
    .orderBy(desc(courses.updatedAt));

  const mods = await db.select().from(courseModules).orderBy(asc(courseModules.sortOrder));
  const allLessons = await db.select().from(lessons).orderBy(asc(lessons.sortOrder));

  return rows.map((r) => {
    const cMods = mods.filter((m) => m.courseId === r.course.id);
    const modIds = new Set(cMods.map((m) => m.id));
    const cLessons = allLessons.filter((l) => modIds.has(l.moduleId));
    return {
      ...r,
      modules: cMods,
      lessonsCount: cLessons.length,
      durationMinutes: cLessons.reduce((s, l) => s + l.durationMinutes, 0),
    };
  });
}

export async function getAdminPayouts() {
  return db
    .select({
      payout: payoutRequests,
      instructorName: user.name,
      instructorEmail: user.email,
    })
    .from(payoutRequests)
    .innerJoin(user, eq(payoutRequests.instructorId, user.id))
    .orderBy(desc(payoutRequests.requestedAt));
}

export async function getAdminUsers() {
  const [allUsers, allEnrolls, allCourses] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
      })
      .from(user)
      .orderBy(desc(user.createdAt)),
    db.select({ userId: enrollments.userId }).from(enrollments),
    db.select({ instructorId: courses.instructorId }).from(courses),
  ]);

  return allUsers.map((u) => ({
    ...u,
    enrollmentsCount: allEnrolls.filter((e) => e.userId === u.id).length,
    coursesCount: allCourses.filter((c) => c.instructorId === u.id).length,
  }));
}

export async function getAdminSettings() {
  const [cats, [policy], logs, allCourses] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.name)),
    db
      .select()
      .from(platformSettings)
      .where(eq(platformSettings.id, "default"))
      .limit(1),
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(50),
    db.select({ categoryId: courses.categoryId }).from(courses),
  ]);

  return {
    categories: cats.map((c) => ({
      ...c,
      courseCount: allCourses.filter((cr) => cr.categoryId === c.id).length,
    })),
    policy: policy ?? {
      id: "default",
      instructorRoyaltyPercent: 85,
      platformTakeRatePercent: 15,
      minimumWithdrawalEtb: 500,
      payoutSchedule: "monthly",
      telebirrFeeCoveredByPlatform: true,
      updatedBy: null,
      updatedAt: new Date(),
    },
    auditLogs: logs,
  };
}
