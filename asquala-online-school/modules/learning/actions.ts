"use server";

import crypto from "node:crypto";
import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  certificates,
  courseModules,
  courses,
  enrollments,
  lessonNotes,
  lessonProgress,
  lessons,
  platformSettings,
  quizAttempts,
  quizQuestions,
  quizzes,
  session as sessionTable,
  studentProfiles,
  user,
} from "@/db/schema";
import { assertCourseAccess } from "@/modules/auth/access";
import { requireSession } from "@/modules/auth/guards";
import {
  computeCertificateGrade,
  gradeQuiz,
} from "@/modules/assessments/scoring";
import { createNotification } from "@/modules/notifications/server";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  headline: z.string().trim().max(160).default(""),
  bio: z.string().trim().max(2000).default(""),
  targetSkills: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  weeklyHoursGoal: z.number().int().min(1).max(60).optional(),
  reminderDays: z.array(z.string()).max(7).optional(),
  reminderTime: z.string().max(10).optional(),
  notifyAnnouncements: z.boolean().optional(),
  notifyDeadlines: z.boolean().optional(),
  notifyWeeklyDigest: z.boolean().optional(),
  notifyNewCourses: z.boolean().optional(),
});

export async function enrollInCourse(courseId: string) {
  const session = await requireSession("/login");

  const [course] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.status, "published")))
    .limit(1);

  if (!course) {
    throw new Error("Published course not found.");
  }

  const [existing] = await db
    .select()
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, session.user.id),
        eq(enrollments.courseId, course.id)
      )
    )
    .limit(1);

  if (existing) {
    return existing;
  }

  // Compute royalty split strictly on the server from platform_settings.
  const [policy] = await db
    .select()
    .from(platformSettings)
    .where(eq(platformSettings.id, "default"))
    .limit(1);

  const royaltyPercent = policy?.instructorRoyaltyPercent ?? 85;
  const amountPaidEtb = course.isPaid ? course.priceEtb : 0;
  const instructorRoyaltyEtb = Math.round((amountPaidEtb * royaltyPercent) / 100);
  const platformFeeEtb = amountPaidEtb - instructorRoyaltyEtb;

  const [inserted] = await db
    .insert(enrollments)
    .values({
      id: `enr-${crypto.randomUUID()}`,
      userId: session.user.id,
      courseId: course.id,
      paymentStatus: course.isPaid ? "demo_paid" : "free",
      amountPaidEtb,
      instructorRoyaltyEtb,
      platformFeeEtb,
    })
    .onConflictDoNothing({ target: [enrollments.userId, enrollments.courseId] })
    .returning();

  const created =
    inserted ??
    (
      await db
        .select()
        .from(enrollments)
        .where(
          and(
            eq(enrollments.userId, session.user.id),
            eq(enrollments.courseId, course.id)
          )
        )
        .limit(1)
    )[0];

  revalidatePath("/student/courses");
  revalidatePath("/student/dashboard");
  revalidatePath(`/student/explore/${course.slug}`);
  return created;
}

export async function toggleLessonCompletion(lessonId: string) {
  const session = await requireSession("/login");

  const [lesson] = await db
    .select()
    .from(lessons)
    .where(eq(lessons.id, lessonId))
    .limit(1);
  if (!lesson) throw new Error("Lesson not found.");

  const [mod] = await db
    .select()
    .from(courseModules)
    .where(eq(courseModules.id, lesson.moduleId))
    .limit(1);
  if (!mod) throw new Error("Course module not found.");

  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, session.user.id),
        eq(enrollments.courseId, mod.courseId)
      )
    )
    .limit(1);
  if (!enrollment) {
    throw new Error("You must be enrolled in this course to track progress.");
  }

  const [existing] = await db
    .select()
    .from(lessonProgress)
    .where(
      and(
        eq(lessonProgress.userId, session.user.id),
        eq(lessonProgress.lessonId, lessonId)
      )
    )
    .limit(1);

  let completed = false;
  if (existing) {
    await db
      .delete(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, session.user.id),
          eq(lessonProgress.lessonId, lessonId)
        )
      );
  } else {
    await db.insert(lessonProgress).values({
      userId: session.user.id,
      lessonId,
    });
    completed = true;
  }

  // Update enrollment lastAccessedAt & check for course completion certificate.
  const courseMods = await db
    .select({ id: courseModules.id })
    .from(courseModules)
    .where(eq(courseModules.courseId, mod.courseId));

  const modIds = courseMods.map((m) => m.id);
  const allCourseLessons =
    modIds.length > 0
      ? await db
          .select({ id: lessons.id })
          .from(lessons)
          .where(inArray(lessons.moduleId, modIds))
      : [];

  const completedRows =
    allCourseLessons.length > 0
      ? await db
          .select({ lessonId: lessonProgress.lessonId })
          .from(lessonProgress)
          .where(
            and(
              eq(lessonProgress.userId, session.user.id),
              inArray(
                lessonProgress.lessonId,
                allCourseLessons.map((l) => l.id)
              )
            )
          )
      : [];

  const isCourseDone =
    allCourseLessons.length > 0 &&
    completedRows.length === allCourseLessons.length;

  await db
    .update(enrollments)
    .set({
      lastAccessedAt: new Date(),
      ...(isCourseDone && !enrollment.completedAt
        ? { completedAt: new Date() }
        : {}),
    })
    .where(eq(enrollments.id, enrollment.id));

  revalidatePath("/student/courses");
  revalidatePath("/student/certificates");
  return { completed, courseCompleted: isCourseDone };
}

export async function markLessonCompleted(lessonId: string) {
  const session = await requireSession("/login");

  const [lesson] = await db
    .select()
    .from(lessons)
    .where(eq(lessons.id, lessonId))
    .limit(1);
  if (!lesson) throw new Error("Lesson not found.");

  const [mod] = await db
    .select()
    .from(courseModules)
    .where(eq(courseModules.id, lesson.moduleId))
    .limit(1);
  if (!mod) throw new Error("Course module not found.");

  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, session.user.id),
        eq(enrollments.courseId, mod.courseId)
      )
    )
    .limit(1);
  if (!enrollment) {
    throw new Error("You must be enrolled in this course to track progress.");
  }

  await db
    .insert(lessonProgress)
    .values({
      userId: session.user.id,
      lessonId,
    })
    .onConflictDoNothing({
      target: [lessonProgress.userId, lessonProgress.lessonId],
    });

  const courseMods = await db
    .select({ id: courseModules.id })
    .from(courseModules)
    .where(eq(courseModules.courseId, mod.courseId));

  const modIds = courseMods.map((m) => m.id);
  const allCourseLessons =
    modIds.length > 0
      ? await db
          .select({ id: lessons.id })
          .from(lessons)
          .where(inArray(lessons.moduleId, modIds))
      : [];

  const completedRows =
    allCourseLessons.length > 0
      ? await db
          .select({ lessonId: lessonProgress.lessonId })
          .from(lessonProgress)
          .where(
            and(
              eq(lessonProgress.userId, session.user.id),
              inArray(
                lessonProgress.lessonId,
                allCourseLessons.map((l) => l.id)
              )
            )
          )
      : [];

  const isCourseDone =
    allCourseLessons.length > 0 &&
    completedRows.length === allCourseLessons.length;

  await db
    .update(enrollments)
    .set({
      lastAccessedAt: new Date(),
      ...(isCourseDone && !enrollment.completedAt
        ? { completedAt: new Date() }
        : {}),
    })
    .where(eq(enrollments.id, enrollment.id));

  revalidatePath("/student/courses");
  revalidatePath("/student/certificates");
  return {
    completed: true,
    completedCount: completedRows.length,
    totalCount: allCourseLessons.length,
    courseCompleted: isCourseDone,
  };
}

export async function requestCourseCertificate(courseId: string) {
  const session = await requireSession("/login");

  const [course] = await db
    .select()
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1);
  if (!course) throw new Error("Course not found.");

  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, session.user.id),
        eq(enrollments.courseId, course.id)
      )
    )
    .limit(1);
  if (!enrollment) {
    throw new Error("You must be enrolled in this course to request a certificate.");
  }

  const courseMods = await db
    .select({ id: courseModules.id })
    .from(courseModules)
    .where(eq(courseModules.courseId, course.id));
  const modIds = courseMods.map((m) => m.id);
  const allLessons =
    modIds.length > 0
      ? await db
          .select({ id: lessons.id })
          .from(lessons)
          .where(inArray(lessons.moduleId, modIds))
      : [];

  const completedRows =
    allLessons.length > 0
      ? await db
          .select({ lessonId: lessonProgress.lessonId })
          .from(lessonProgress)
          .where(
            and(
              eq(lessonProgress.userId, session.user.id),
              inArray(
                lessonProgress.lessonId,
                allLessons.map((l) => l.id)
              )
            )
          )
      : [];

  if (allLessons.length === 0 || completedRows.length < allLessons.length) {
    throw new Error(
      `Complete all lessons before requesting your certificate (${completedRows.length}/${allLessons.length} done).`
    );
  }

  const [existing] = await db
    .select()
    .from(certificates)
    .where(eq(certificates.enrollmentId, enrollment.id))
    .limit(1);

  if (existing?.status === "issued") {
    return {
      status: "issued" as const,
      verificationCode: existing.verificationCode,
    };
  }
  if (existing?.status === "pending_approval") {
    return {
      status: "pending_approval" as const,
      verificationCode: existing.verificationCode,
    };
  }

  const courseQuizzes = await db
    .select({ id: quizzes.id })
    .from(quizzes)
    .where(eq(quizzes.courseId, course.id));
  const quizIds = courseQuizzes.map((q) => q.id);
  const attemptRows =
    quizIds.length > 0
      ? await db
          .select({
            quizId: quizAttempts.quizId,
            scorePercent: quizAttempts.scorePercent,
          })
          .from(quizAttempts)
          .where(
            and(
              eq(quizAttempts.userId, session.user.id),
              inArray(quizAttempts.quizId, quizIds)
            )
          )
      : [];

  const { gradePercent, withDistinction } = computeCertificateGrade(
    quizIds,
    attemptRows
  );

  const verificationCode =
    existing?.verificationCode ??
    `ASQ-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  if (existing) {
    await db
      .update(certificates)
      .set({
        status: "pending_approval",
        gradePercent,
        withDistinction,
        reviewNote: null,
        reviewedBy: null,
        reviewedAt: null,
        requestedAt: new Date(),
        issuedAt: null,
      })
      .where(eq(certificates.id, existing.id));
  } else {
    await db.insert(certificates).values({
      id: `cert-${crypto.randomUUID()}`,
      enrollmentId: enrollment.id,
      userId: session.user.id,
      courseId: course.id,
      verificationCode,
      gradePercent,
      withDistinction,
      status: "pending_approval",
      requestedAt: new Date(),
      issuedAt: null,
    });
  }

  await db
    .update(enrollments)
    .set({ completedAt: enrollment.completedAt ?? new Date() })
    .where(eq(enrollments.id, enrollment.id));

  await createNotification({
    userId: course.instructorId,
    title: "Certificate Approval Requested",
    body: `${session.user.name} completed "${course.title}" (${gradePercent}%) and requested a certificate.`,
    type: "certificate_request",
    href: "/instructor/certificates",
  });

  revalidatePath("/student/courses");
  revalidatePath(`/student/courses/${course.slug}`);
  revalidatePath("/student/certificates");
  revalidatePath("/instructor/certificates");
  return {
    status: "pending_approval" as const,
    verificationCode,
    gradePercent,
  };
}

export async function saveLessonNote(lessonId: string, content: string) {
  const session = await requireSession("/login");
  const safeContent = z.string().max(20000).parse(content);

  const [lessonRow] = await db
    .select({ courseId: courseModules.courseId })
    .from(lessons)
    .innerJoin(courseModules, eq(lessons.moduleId, courseModules.id))
    .where(eq(lessons.id, lessonId))
    .limit(1);
  if (!lessonRow) {
    throw new Error("Lesson not found.");
  }

  await assertCourseAccess(
    session.user.id,
    session.user.role,
    lessonRow.courseId,
    "You must be enrolled in this course to save lesson notes."
  );

  await db
    .insert(lessonNotes)
    .values({
      userId: session.user.id,
      lessonId,
      content: safeContent,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [lessonNotes.userId, lessonNotes.lessonId],
      set: { content: safeContent, updatedAt: new Date() },
    });

  return { saved: true };
}

export async function submitQuizAttempt(input: {
  quizId: string;
  answers: Record<string, string>;
  timeSpentSeconds: number;
}) {
  const session = await requireSession("/login");
  const parsed = z
    .object({
      quizId: z.string().min(1),
      answers: z.record(z.string(), z.string()),
      timeSpentSeconds: z.number().int().min(0).max(86400).default(0),
    })
    .parse(input);

  const [quiz] = await db
    .select()
    .from(quizzes)
    .where(eq(quizzes.id, parsed.quizId))
    .limit(1);
  if (!quiz) throw new Error("Quiz not found.");

  await assertCourseAccess(
    session.user.id,
    session.user.role,
    quiz.courseId,
    "You must be enrolled in this course to submit this quiz."
  );

  const questions = await db
    .select()
    .from(quizQuestions)
    .where(eq(quizQuestions.quizId, quiz.id));

  const graded = gradeQuiz(questions, parsed.answers, quiz.passingScorePercent);

  const [attempt] = await db
    .insert(quizAttempts)
    .values({
      id: `att-${crypto.randomUUID()}`,
      quizId: quiz.id,
      userId: session.user.id,
      answers: parsed.answers,
      correctCount: graded.correctCount,
      totalCount: graded.totalCount,
      scorePercent: graded.scorePercent,
      passed: graded.passed,
      timeSpentSeconds: parsed.timeSpentSeconds,
    })
    .returning();

  return {
    attemptId: attempt.id,
    ...graded,
    review: questions.map((q) => ({
      questionId: q.id,
      selectedOptionId: parsed.answers[q.id] ?? null,
      correctOptionId: q.correctOptionId,
      explanation: q.explanation,
    })),
  };
}

export async function verifyCertificateByCode(code: string) {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const [row] = await db
    .select({
      certificate: certificates,
      courseTitle: courses.title,
      courseSlug: courses.slug,
      studentName: user.name,
    })
    .from(certificates)
    .innerJoin(courses, eq(certificates.courseId, courses.id))
    .innerJoin(user, eq(certificates.userId, user.id))
    .where(
      and(
        eq(certificates.verificationCode, normalized),
        eq(certificates.status, "issued")
      )
    )
    .limit(1);

  return row ?? null;
}

export async function updateStudentProfile(
  input: z.input<typeof updateProfileSchema>
) {
  const session = await requireSession("/login");
  const parsed = updateProfileSchema.parse(input);

  await db
    .update(user)
    .set({ name: parsed.name, updatedAt: new Date() })
    .where(eq(user.id, session.user.id));

  await db
    .insert(studentProfiles)
    .values({
      userId: session.user.id,
      headline: parsed.headline,
      bio: parsed.bio,
      targetSkills: parsed.targetSkills,
      ...(parsed.weeklyHoursGoal !== undefined
        ? { weeklyHoursGoal: parsed.weeklyHoursGoal }
        : {}),
      ...(parsed.reminderDays !== undefined
        ? { reminderDays: parsed.reminderDays }
        : {}),
      ...(parsed.reminderTime !== undefined
        ? { reminderTime: parsed.reminderTime }
        : {}),
      ...(parsed.notifyAnnouncements !== undefined
        ? { notifyAnnouncements: parsed.notifyAnnouncements }
        : {}),
      ...(parsed.notifyDeadlines !== undefined
        ? { notifyDeadlines: parsed.notifyDeadlines }
        : {}),
      ...(parsed.notifyWeeklyDigest !== undefined
        ? { notifyWeeklyDigest: parsed.notifyWeeklyDigest }
        : {}),
      ...(parsed.notifyNewCourses !== undefined
        ? { notifyNewCourses: parsed.notifyNewCourses }
        : {}),
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: studentProfiles.userId,
      set: {
        headline: parsed.headline,
        bio: parsed.bio,
        targetSkills: parsed.targetSkills,
        ...(parsed.weeklyHoursGoal !== undefined
          ? { weeklyHoursGoal: parsed.weeklyHoursGoal }
          : {}),
        ...(parsed.reminderDays !== undefined
          ? { reminderDays: parsed.reminderDays }
          : {}),
        ...(parsed.reminderTime !== undefined
          ? { reminderTime: parsed.reminderTime }
          : {}),
        ...(parsed.notifyAnnouncements !== undefined
          ? { notifyAnnouncements: parsed.notifyAnnouncements }
          : {}),
        ...(parsed.notifyDeadlines !== undefined
          ? { notifyDeadlines: parsed.notifyDeadlines }
          : {}),
        ...(parsed.notifyWeeklyDigest !== undefined
          ? { notifyWeeklyDigest: parsed.notifyWeeklyDigest }
          : {}),
        ...(parsed.notifyNewCourses !== undefined
          ? { notifyNewCourses: parsed.notifyNewCourses }
          : {}),
        updatedAt: new Date(),
      },
    });

  revalidatePath("/student/settings");
  return { saved: true };
}

export async function listActiveSessions() {
  const session = await requireSession("/login");
  const rows = await db
    .select({
      id: sessionTable.id,
      userAgent: sessionTable.userAgent,
      ipAddress: sessionTable.ipAddress,
      createdAt: sessionTable.createdAt,
      expiresAt: sessionTable.expiresAt,
    })
    .from(sessionTable)
    .where(eq(sessionTable.userId, session.user.id))
    .orderBy(desc(sessionTable.createdAt));

  return rows.map((row) => ({
    ...row,
    isCurrent: row.id === session.session.id,
  }));
}

export async function revokeOtherSessions() {
  const session = await requireSession("/login");
  await db
    .delete(sessionTable)
    .where(
      and(
        eq(sessionTable.userId, session.user.id),
        ne(sessionTable.id, session.session.id)
      )
    );
  revalidatePath("/student/settings");
  return { revoked: true };
}
