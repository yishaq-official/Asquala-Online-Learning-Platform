"use server";

import crypto from "node:crypto";
import { and, asc, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  categories,
  courseModules,
  courses,
  lessons,
  quizQuestions,
  quizzes,
} from "@/db/schema";
import { requireRole } from "@/modules/auth/guards";
import { extractYouTubeVideoId, getYouTubeThumbnailUrl } from "@/lib/youtube";

const createCourseSchema = z.object({
  title: z.string().trim().min(3).max(160),
  subtitle: z.string().trim().max(240).optional().default(""),
  summary: z.string().trim().max(500).optional().default(""),
  description: z.string().trim().max(5000).optional().default(""),
  categoryId: z.string().trim().optional().nullable(),
  level: z
    .enum(["Beginner", "Intermediate", "Advanced", "All Levels"])
    .default("Beginner"),
  language: z.enum(["English", "Amharic", "Afaan Oromoo"]).default("English"),
  isPaid: z.boolean().default(false),
  priceEtb: z.number().int().min(0).max(500000).default(0),
  thumbnailUrl: z.string().trim().optional().default(""),
  promoYoutubeUrl: z.string().trim().optional().default(""),
  whatYouWillLearn: z.array(z.string().trim().min(1)).max(20).default([]),
  prerequisites: z.array(z.string().trim().min(1)).max(20).default([]),
  certificateAvailable: z.boolean().default(true),
});

const moduleSchema = z.object({
  id: z.string().optional(),
  courseId: z.string().min(1),
  title: z.string().trim().min(2).max(160),
  sortOrder: z.number().int().min(0).default(0),
});

const lessonSchema = z.object({
  id: z.string().optional(),
  moduleId: z.string().min(1),
  title: z.string().trim().min(2).max(160),
  type: z.enum(["video", "reading", "quiz"]),
  sortOrder: z.number().int().min(0).default(0),
  durationMinutes: z.number().int().min(1).max(600).default(10),
  isPreview: z.boolean().default(false),
  youtubeUrl: z.string().trim().optional().nullable(),
  readingMarkdown: z.string().max(50000).optional().nullable(),
  quizId: z.string().optional().nullable(),
  resources: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().trim().min(1).max(120),
        type: z.enum(["pdf", "zip", "github", "link"]),
        size: z.string().optional(),
        url: z
          .string()
          .trim()
          .refine((val) => {
            try {
              const u = new URL(val);
              return u.protocol === "https:" || u.protocol === "http:";
            } catch {
              return false;
            }
          }, "Resource URL must start with http:// or https://"),
      })
    )
    .default([]),
});

const quizSchema = z.object({
  id: z.string().optional(),
  courseId: z.string().min(1),
  title: z.string().trim().min(2).max(160),
  durationMinutes: z.number().int().min(1).max(180).default(15),
  passingScorePercent: z.number().int().min(1).max(100).default(70),
  questions: z
    .array(
      z.object({
        id: z.string().optional(),
        questionText: z.string().trim().min(3).max(1000),
        codeSnippet: z.string().optional().nullable(),
        options: z
          .array(
            z.object({
              id: z.string().min(1),
              text: z.string().trim().min(1).max(500),
            })
          )
          .min(2)
          .max(6),
        correctOptionId: z.string().min(1),
        explanation: z.string().max(2000).default(""),
      })
    )
    .min(1)
    .max(50),
});

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 72) || "course"
  );
}

async function assertCourseOwnerOrAdmin(courseId: string, userId: string, role: string) {
  const [course] = await db
    .select()
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1);

  if (!course) {
    throw new Error("Course not found.");
  }
  if (role !== "admin" && course.instructorId !== userId) {
    throw new Error("Forbidden: you do not own this course.");
  }
  return course;
}

export async function listActiveCategories() {
  return db
    .select()
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.name));
}

export async function listPublishedCourses(categorySlug?: string) {
  const rows = await db
    .select({
      course: courses,
      category: categories,
    })
    .from(courses)
    .leftJoin(categories, eq(courses.categoryId, categories.id))
    .where(eq(courses.status, "published"))
    .orderBy(desc(courses.publishedAt));

  if (categorySlug && categorySlug !== "all") {
    return rows.filter((row) => row.category?.slug === categorySlug);
  }
  return rows;
}

export async function getInstructorCourses() {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  return db
    .select()
    .from(courses)
    .where(eq(courses.instructorId, session.user.id))
    .orderBy(desc(courses.updatedAt));
}

export async function createCourse(input: z.input<typeof createCourseSchema>) {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const parsed = createCourseSchema.parse(input);

  const promoYoutubeId = parsed.promoYoutubeUrl
    ? extractYouTubeVideoId(parsed.promoYoutubeUrl)
    : null;
  if (parsed.promoYoutubeUrl && !promoYoutubeId) {
    throw new Error("Invalid YouTube promotional video URL.");
  }

  const courseId = `crs-${crypto.randomUUID()}`;
  const slug = `${slugify(parsed.title)}-${courseId.slice(-6)}`;
  const thumbnailUrl =
    parsed.thumbnailUrl ||
    (promoYoutubeId ? getYouTubeThumbnailUrl(promoYoutubeId) : "");

  const [created] = await db
    .insert(courses)
    .values({
      id: courseId,
      instructorId: session.user.id,
      categoryId: parsed.categoryId || null,
      title: parsed.title,
      slug,
      subtitle: parsed.subtitle,
      summary: parsed.summary,
      description: parsed.description,
      thumbnailUrl,
      promoYoutubeId,
      level: parsed.level,
      language: parsed.language,
      isPaid: parsed.isPaid,
      priceEtb: parsed.isPaid ? parsed.priceEtb : 0,
      whatYouWillLearn: parsed.whatYouWillLearn,
      prerequisites: parsed.prerequisites,
      certificateAvailable: parsed.certificateAvailable,
      status: "draft",
    })
    .returning();

  revalidatePath("/instructor/courses");
  return created;
}

export async function updateCourseSettings(
  courseId: string,
  input: Partial<z.input<typeof createCourseSchema>>
) {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  await assertCourseOwnerOrAdmin(courseId, session.user.id, session.user.role ?? "student");

  const parsed = createCourseSchema.partial().parse(input);
  let promoYoutubeId: string | null | undefined;
  if (parsed.promoYoutubeUrl !== undefined) {
    promoYoutubeId = parsed.promoYoutubeUrl
      ? extractYouTubeVideoId(parsed.promoYoutubeUrl)
      : null;
    if (parsed.promoYoutubeUrl && !promoYoutubeId) {
      throw new Error("Invalid YouTube promotional video URL.");
    }
  }

  const [updated] = await db
    .update(courses)
    .set({
      title: parsed.title,
      subtitle: parsed.subtitle,
      summary: parsed.summary,
      description: parsed.description,
      categoryId: parsed.categoryId,
      level: parsed.level,
      language: parsed.language,
      isPaid: parsed.isPaid,
      priceEtb:
        parsed.isPaid === false ? 0 : parsed.priceEtb,
      thumbnailUrl: parsed.thumbnailUrl,
      ...(promoYoutubeId !== undefined ? { promoYoutubeId } : {}),
      whatYouWillLearn: parsed.whatYouWillLearn,
      prerequisites: parsed.prerequisites,
      certificateAvailable: parsed.certificateAvailable,
      updatedAt: new Date(),
    })
    .where(eq(courses.id, courseId))
    .returning();

  revalidatePath("/instructor/courses");
  revalidatePath(`/instructor/courses/${courseId}/settings`);
  return updated;
}

export async function submitCourseForReview(courseId: string) {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  await assertCourseOwnerOrAdmin(courseId, session.user.id, session.user.role ?? "student");

  const [updated] = await db
    .update(courses)
    .set({
      status: "pending_review",
      statusNote: null,
      updatedAt: new Date(),
    })
    .where(eq(courses.id, courseId))
    .returning();

  revalidatePath("/instructor/courses");
  revalidatePath("/admin/courses");
  return updated;
}

export async function upsertCourseModule(input: z.input<typeof moduleSchema>) {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const parsed = moduleSchema.parse(input);
  await assertCourseOwnerOrAdmin(
    parsed.courseId,
    session.user.id,
    session.user.role ?? "student"
  );

  if (parsed.id) {
    const [updated] = await db
      .update(courseModules)
      .set({ title: parsed.title, sortOrder: parsed.sortOrder })
      .where(
        and(
          eq(courseModules.id, parsed.id),
          eq(courseModules.courseId, parsed.courseId)
        )
      )
      .returning();
    revalidatePath(`/instructor/courses/${parsed.courseId}/curriculum`);
    return updated;
  }

  const [created] = await db
    .insert(courseModules)
    .values({
      id: `mod-${crypto.randomUUID()}`,
      courseId: parsed.courseId,
      title: parsed.title,
      sortOrder: parsed.sortOrder,
    })
    .returning();

  revalidatePath(`/instructor/courses/${parsed.courseId}/curriculum`);
  return created;
}

export async function upsertLesson(input: z.input<typeof lessonSchema>) {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const parsed = lessonSchema.parse(input);

  const [mod] = await db
    .select()
    .from(courseModules)
    .where(eq(courseModules.id, parsed.moduleId))
    .limit(1);
  if (!mod) throw new Error("Module not found.");

  await assertCourseOwnerOrAdmin(
    mod.courseId,
    session.user.id,
    session.user.role ?? "student"
  );

  let youtubeVideoId: string | null = null;
  if (parsed.type === "video" && parsed.youtubeUrl) {
    youtubeVideoId = extractYouTubeVideoId(parsed.youtubeUrl);
    if (!youtubeVideoId) {
      throw new Error(
        "Invalid YouTube URL or video ID. Use a youtube.com/watch?v=, youtu.be/, or 11-character ID."
      );
    }
  }

  const payload = {
    moduleId: parsed.moduleId,
    title: parsed.title,
    type: parsed.type,
    sortOrder: parsed.sortOrder,
    durationMinutes: parsed.durationMinutes,
    isPreview: parsed.isPreview,
    youtubeUrl: parsed.type === "video" ? parsed.youtubeUrl ?? null : null,
    youtubeVideoId: parsed.type === "video" ? youtubeVideoId : null,
    readingMarkdown:
      parsed.type === "reading" ? parsed.readingMarkdown ?? "" : null,
    quizId: parsed.type === "quiz" ? parsed.quizId ?? null : null,
    resources: parsed.resources,
    updatedAt: new Date(),
  };

  if (parsed.id) {
    const [updated] = await db
      .update(lessons)
      .set(payload)
      .where(and(eq(lessons.id, parsed.id), eq(lessons.moduleId, parsed.moduleId)))
      .returning();
    revalidatePath(`/instructor/courses/${mod.courseId}/curriculum`);
    return updated;
  }

  const [created] = await db
    .insert(lessons)
    .values({
      id: `les-${crypto.randomUUID()}`,
      ...payload,
    })
    .returning();

  revalidatePath(`/instructor/courses/${mod.courseId}/curriculum`);
  return created;
}

export async function saveQuiz(input: z.input<typeof quizSchema>) {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const parsed = quizSchema.parse(input);
  await assertCourseOwnerOrAdmin(
    parsed.courseId,
    session.user.id,
    session.user.role ?? "student"
  );

  for (const q of parsed.questions) {
    if (!q.options.some((opt) => opt.id === q.correctOptionId)) {
      throw new Error("Every question's correctOptionId must match one of its options.");
    }
  }

  const quizId = parsed.id || `quiz-${crypto.randomUUID()}`;

  await db.transaction(async (tx) => {
    if (parsed.id) {
      await tx
        .update(quizzes)
        .set({
          title: parsed.title,
          durationMinutes: parsed.durationMinutes,
          passingScorePercent: parsed.passingScorePercent,
          updatedAt: new Date(),
        })
        .where(and(eq(quizzes.id, quizId), eq(quizzes.courseId, parsed.courseId)));
      await tx.delete(quizQuestions).where(eq(quizQuestions.quizId, quizId));
    } else {
      await tx.insert(quizzes).values({
        id: quizId,
        courseId: parsed.courseId,
        title: parsed.title,
        durationMinutes: parsed.durationMinutes,
        passingScorePercent: parsed.passingScorePercent,
      });
    }

    await tx.insert(quizQuestions).values(
      parsed.questions.map((q, index) => ({
        id: q.id || `qq-${crypto.randomUUID()}`,
        quizId,
        sortOrder: index + 1,
        questionText: q.questionText,
        codeSnippet: q.codeSnippet ?? null,
        options: q.options,
        correctOptionId: q.correctOptionId,
        explanation: q.explanation,
      }))
    );
  });

  revalidatePath(`/instructor/courses/${parsed.courseId}/quizzes`);
  return { quizId };
}
