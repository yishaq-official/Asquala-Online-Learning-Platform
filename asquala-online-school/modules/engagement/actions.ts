"use server";

import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  courseAnnouncements,
  courseModules,
  courseReviews,
  courses,
  enrollments,
  lessonQaReplies,
  lessonQaThreads,
  lessons,
} from "@/db/schema";
import { assertCourseAccess } from "@/modules/auth/access";
import { requireRole, requireSession } from "@/modules/auth/guards";

export async function createCourseReview(input: {
  courseId: string;
  rating: number;
  comment: string;
}) {
  const session = await requireSession("/login");
  const parsed = z
    .object({
      courseId: z.string().min(1),
      rating: z.number().int().min(1).max(5),
      comment: z.string().trim().min(3).max(2000),
    })
    .parse(input);

  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, session.user.id),
        eq(enrollments.courseId, parsed.courseId)
      )
    )
    .limit(1);
  if (!enrollment) {
    throw new Error("You must be enrolled in this course to leave a review.");
  }

  await db
    .insert(courseReviews)
    .values({
      id: `rev-${crypto.randomUUID()}`,
      courseId: parsed.courseId,
      userId: session.user.id,
      rating: parsed.rating,
      comment: parsed.comment,
    })
    .onConflictDoUpdate({
      target: [courseReviews.userId, courseReviews.courseId],
      set: { rating: parsed.rating, comment: parsed.comment },
    });

  revalidatePath("/student/explore");
  return { ok: true };
}

export async function createAnnouncement(input: {
  courseId: string;
  title: string;
  content: string;
  isPinned?: boolean;
}) {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const parsed = z
    .object({
      courseId: z.string().min(1),
      title: z.string().trim().min(3).max(160),
      content: z.string().trim().min(3).max(3000),
      isPinned: z.boolean().default(false),
    })
    .parse(input);

  const [course] = await db
    .select()
    .from(courses)
    .where(eq(courses.id, parsed.courseId))
    .limit(1);
  if (!course) throw new Error("Course not found.");
  if (session.user.role !== "admin" && course.instructorId !== session.user.id) {
    throw new Error("Forbidden.");
  }

  const [created] = await db
    .insert(courseAnnouncements)
    .values({
      id: `ann-${crypto.randomUUID()}`,
      courseId: parsed.courseId,
      authorId: session.user.id,
      title: parsed.title,
      content: parsed.content,
      isPinned: parsed.isPinned,
    })
    .returning();

  revalidatePath(`/student/courses/${course.slug}`);
  return created;
}

export async function createQaThread(input: {
  courseId: string;
  lessonId: string;
  title: string;
  body: string;
}) {
  const session = await requireSession("/login");
  const parsed = z
    .object({
      courseId: z.string().min(1),
      lessonId: z.string().min(1),
      title: z.string().trim().min(3).max(160),
      body: z.string().trim().min(3).max(3000),
    })
    .parse(input);

  const [lessonRow] = await db
    .select({ courseId: courseModules.courseId })
    .from(lessons)
    .innerJoin(courseModules, eq(lessons.moduleId, courseModules.id))
    .where(eq(lessons.id, parsed.lessonId))
    .limit(1);

  if (!lessonRow || lessonRow.courseId !== parsed.courseId) {
    throw new Error("Lesson does not belong to the specified course.");
  }

  await assertCourseAccess(
    session.user.id,
    session.user.role,
    parsed.courseId,
    "You must be enrolled in this course to ask a question."
  );

  const [created] = await db
    .insert(lessonQaThreads)
    .values({
      id: `qa-${crypto.randomUUID()}`,
      courseId: parsed.courseId,
      lessonId: parsed.lessonId,
      authorId: session.user.id,
      title: parsed.title,
      body: parsed.body,
    })
    .returning();

  revalidatePath("/instructor/qa");
  return created;
}

export async function replyToQaThread(threadId: string, body: string) {
  const session = await requireSession("/login");
  const safeBody = z.string().trim().min(1).max(3000).parse(body);

  const [thread] = await db
    .select({ id: lessonQaThreads.id, courseId: lessonQaThreads.courseId })
    .from(lessonQaThreads)
    .where(eq(lessonQaThreads.id, threadId))
    .limit(1);

  if (!thread) {
    throw new Error("Q&A thread not found.");
  }

  await assertCourseAccess(
    session.user.id,
    session.user.role,
    thread.courseId,
    "You must be enrolled in this course to reply to this thread."
  );

  const [created] = await db
    .insert(lessonQaReplies)
    .values({
      id: `qar-${crypto.randomUUID()}`,
      threadId,
      authorId: session.user.id,
      body: safeBody,
    })
    .returning();

  revalidatePath("/instructor/qa");
  return created;
}

export async function toggleQaResolved(threadId: string) {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const [thread] = await db
    .select()
    .from(lessonQaThreads)
    .where(eq(lessonQaThreads.id, threadId))
    .limit(1);
  if (!thread) throw new Error("Q&A thread not found.");

  const [course] = await db
    .select()
    .from(courses)
    .where(eq(courses.id, thread.courseId))
    .limit(1);
  if (
    session.user.role !== "admin" &&
    course &&
    course.instructorId !== session.user.id
  ) {
    throw new Error("Forbidden.");
  }

  const [updated] = await db
    .update(lessonQaThreads)
    .set({ isResolved: !thread.isResolved })
    .where(eq(lessonQaThreads.id, threadId))
    .returning();

  revalidatePath("/instructor/qa");
  return updated;
}
