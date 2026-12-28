"use server";

import { and, desc, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  certificates,
  courses,
  quizAttempts,
  quizzes,
  user,
} from "@/db/schema";
import { requireRole } from "@/modules/auth/guards";
import { computeCertificateGrade } from "@/modules/assessments/scoring";
import { createNotification } from "@/modules/notifications/server";

export interface InstructorCertificateRequestRow {
  id: string;
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  verificationCode: string;
  gradePercent: number;
  withDistinction: boolean;
  status: string;
  reviewNote: string | null;
  requestedAt: string;
  issuedAt: string | null;
}

export async function listCertificateRequests(): Promise<
  InstructorCertificateRequestRow[]
> {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");

  const rows = await db
    .select({
      cert: certificates,
      courseTitle: courses.title,
      courseSlug: courses.slug,
      courseInstructorId: courses.instructorId,
      studentName: user.name,
      studentEmail: user.email,
    })
    .from(certificates)
    .innerJoin(courses, eq(certificates.courseId, courses.id))
    .innerJoin(user, eq(certificates.userId, user.id))
    .where(
      session.user.role === "admin"
        ? undefined
        : eq(courses.instructorId, session.user.id)
    )
    .orderBy(desc(certificates.requestedAt));

  return rows.map((row) => ({
    id: row.cert.id,
    courseId: row.cert.courseId,
    courseTitle: row.courseTitle,
    courseSlug: row.courseSlug,
    studentId: row.cert.userId,
    studentName: row.studentName,
    studentEmail: row.studentEmail,
    verificationCode: row.cert.verificationCode,
    gradePercent: row.cert.gradePercent,
    withDistinction: row.cert.withDistinction,
    status: row.cert.status,
    reviewNote: row.cert.reviewNote,
    requestedAt: row.cert.requestedAt.toLocaleDateString(),
    issuedAt: row.cert.issuedAt ? row.cert.issuedAt.toLocaleDateString() : null,
  }));
}

const reviewSchema = z.object({
  certificateId: z.string().min(1),
  decision: z.enum(["approved", "rejected"]),
  note: z.string().trim().max(1000).optional(),
});

export async function reviewCertificateRequest(
  input: z.input<typeof reviewSchema>
) {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const parsed = reviewSchema.parse(input);

  const [row] = await db
    .select({
      cert: certificates,
      courseTitle: courses.title,
      courseSlug: courses.slug,
      instructorId: courses.instructorId,
    })
    .from(certificates)
    .innerJoin(courses, eq(certificates.courseId, courses.id))
    .where(eq(certificates.id, parsed.certificateId))
    .limit(1);

  if (!row) {
    throw new Error("Certificate request not found.");
  }

  if (
    session.user.role !== "admin" &&
    row.instructorId !== session.user.id
  ) {
    throw new Error("Forbidden.");
  }

  if (parsed.decision === "approved") {
    const courseQuizzes = await db
      .select({ id: quizzes.id })
      .from(quizzes)
      .where(eq(quizzes.courseId, row.cert.courseId));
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
                eq(quizAttempts.userId, row.cert.userId),
                inArray(quizAttempts.quizId, quizIds)
              )
            )
        : [];
    const { gradePercent, withDistinction } = computeCertificateGrade(
      quizIds,
      attemptRows
    );

    await db
      .update(certificates)
      .set({
        status: "issued",
        gradePercent,
        withDistinction,
        reviewNote: parsed.note ?? null,
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
        issuedAt: new Date(),
      })
      .where(eq(certificates.id, row.cert.id));

    await createNotification({
      userId: row.cert.userId,
      title: "Certificate Approved!",
      body: `Your certificate for "${row.courseTitle}" (${gradePercent}%) has been approved and issued.`,
      type: "certificate_approved",
      href: "/student/certificates",
    });
  } else {
    const rejectionNote =
      parsed.note && parsed.note.length > 0
        ? parsed.note
        : "Please complete the remaining assessments and resubmit.";

    await db
      .update(certificates)
      .set({
        status: "rejected",
        reviewNote: rejectionNote,
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
        issuedAt: null,
      })
      .where(eq(certificates.id, row.cert.id));

    await createNotification({
      userId: row.cert.userId,
      title: "Certificate Needs Revision",
      body: `Your certificate request for "${row.courseTitle}" needs attention: ${rejectionNote}`,
      type: "certificate_rejected",
      href: `/student/courses/${row.courseSlug}`,
    });
  }

  revalidatePath("/instructor/certificates");
  revalidatePath("/student/certificates");
  revalidatePath(`/student/courses/${row.courseSlug}`);
  return { ok: true, decision: parsed.decision };
}
