import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  courseModules,
  courseReviews,
  courses,
  enrollments,
  instructorApplications,
  lessonQaReplies,
  lessonQaThreads,
  lessons,
  payoutRequests,
  quizQuestions,
  quizzes,
  user,
} from "@/db/schema";
import type {
  CoursePublishStatus,
  InstructorCourseItem,
  InstructorStatKPIs,
} from "@/types/instructor";

export async function getInstructorCoursesWithStats(userId: string) {
  const courseRows = await db
    .select({
      course: courses,
      categoryName: categories.name,
    })
    .from(courses)
    .leftJoin(categories, eq(courses.categoryId, categories.id))
    .where(eq(courses.instructorId, userId))
    .orderBy(desc(courses.updatedAt));

  const courseIds = courseRows.map((r) => r.course.id);

  const [modRows, enrollRows, reviewRows] = await Promise.all([
    courseIds.length > 0
      ? db
          .select()
          .from(courseModules)
          .where(inArray(courseModules.courseId, courseIds))
      : [],
    courseIds.length > 0
      ? db
          .select()
          .from(enrollments)
          .where(inArray(enrollments.courseId, courseIds))
      : [],
    courseIds.length > 0
      ? db
          .select()
          .from(courseReviews)
          .where(inArray(courseReviews.courseId, courseIds))
      : [],
  ]);

  const modIds = modRows.map((m) => m.id);
  const lessonRows =
    modIds.length > 0
      ? await db
          .select()
          .from(lessons)
          .where(inArray(lessons.moduleId, modIds))
      : [];

  const modToCourse = new Map(modRows.map((m) => [m.id, m.courseId]));

  const items: InstructorCourseItem[] = courseRows.map((r) => {
    const cid = r.course.id;
    const cLessons = lessonRows.filter((l) => modToCourse.get(l.moduleId) === cid);
    const cEnrolls = enrollRows.filter((e) => e.courseId === cid);
    const cReviews = reviewRows.filter((rev) => rev.courseId === cid);
    const avgRating =
      cReviews.length > 0
        ? Math.round(
            (cReviews.reduce((s, rev) => s + rev.rating, 0) / cReviews.length) *
              10
          ) / 10
        : 0;

    return {
      id: cid,
      title: r.course.title,
      slug: r.course.slug,
      thumbnailUrl:
        r.course.thumbnailUrl ||
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=80",
      category: r.categoryName ?? "General",
      status:
        r.course.status === "published"
          ? "published"
          : r.course.status === "pending_review" || r.course.status === "in_audit"
            ? "under_review"
            : r.course.status === "archived"
              ? "archived"
              : ("draft" as CoursePublishStatus),
      price: r.course.isPaid ? r.course.priceEtb : 0,
      enrolledStudentsCount: cEnrolls.length,
      averageRating: avgRating,
      reviewsCount: cReviews.length,
      totalLessonsCount: cLessons.length,
      totalDurationMinutes: cLessons.reduce((s, l) => s + l.durationMinutes, 0),
      publishedAt: r.course.publishedAt?.toISOString(),
      lastUpdatedAt: r.course.updatedAt.toISOString(),
    };
  });

  const totalRevenueETB = enrollRows.reduce(
    (s, e) => s + e.instructorRoyaltyEtb,
    0
  );
  const monthAgo = new Date();
  monthAgo.setUTCDate(monthAgo.getUTCDate() - 30);
  const revenueThisMonthETB = enrollRows
    .filter((e) => e.enrolledAt >= monthAgo)
    .reduce((s, e) => s + e.instructorRoyaltyEtb, 0);

  const uniqueStudents = new Set(enrollRows.map((e) => e.userId));
  const avgAll =
    reviewRows.length > 0
      ? Math.round(
          (reviewRows.reduce((s, rev) => s + rev.rating, 0) /
            reviewRows.length) *
            10
        ) / 10
      : 0;

  const kpis: InstructorStatKPIs = {
    totalRevenueETB,
    revenueThisMonthETB,
    totalStudentsCount: uniqueStudents.size,
    activeStudentsThisWeek: uniqueStudents.size,
    averageRating: avgAll,
    totalReviewsCount: reviewRows.length,
    publishedCoursesCount: items.filter((c) => c.status === "published").length,
    draftCoursesCount: items.filter((c) => c.status === "draft").length,
  };

  return { items, kpis, enrollRows, reviewRows, courseIds };
}

export async function getInstructorRecentEnrollments(userId: string) {
  const { courseIds } = await getInstructorCoursesWithStats(userId);
  if (courseIds.length === 0) return [];

  const rows = await db
    .select({
      enrollment: enrollments,
      studentName: user.name,
      courseTitle: courses.title,
    })
    .from(enrollments)
    .innerJoin(user, eq(enrollments.userId, user.id))
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(inArray(enrollments.courseId, courseIds))
    .orderBy(desc(enrollments.enrolledAt))
    .limit(6);

  return rows.map((r) => ({
    id: r.enrollment.id,
    studentName: r.studentName,
    courseTitle: r.courseTitle,
    amountEtb: r.enrollment.instructorRoyaltyEtb,
    enrolledAt: r.enrollment.enrolledAt.toLocaleDateString(),
  }));
}

export async function getInstructorQaThreads(userId: string) {
  const instructorCourses = await db
    .select({ id: courses.id, title: courses.title })
    .from(courses)
    .where(eq(courses.instructorId, userId));

  const courseIds = instructorCourses.map((c) => c.id);
  if (courseIds.length === 0) return [];

  const courseTitleMap = new Map(instructorCourses.map((c) => [c.id, c.title]));
  const threadRows = await db
    .select({
      thread: lessonQaThreads,
      authorName: user.name,
      lessonTitle: lessons.title,
    })
    .from(lessonQaThreads)
    .innerJoin(user, eq(lessonQaThreads.authorId, user.id))
    .innerJoin(lessons, eq(lessonQaThreads.lessonId, lessons.id))
    .where(inArray(lessonQaThreads.courseId, courseIds))
    .orderBy(desc(lessonQaThreads.createdAt));

  const threadIds = threadRows.map((t) => t.thread.id);
  const replyRows =
    threadIds.length > 0
      ? await db
          .select({
            reply: lessonQaReplies,
            authorName: user.name,
          })
          .from(lessonQaReplies)
          .innerJoin(user, eq(lessonQaReplies.authorId, user.id))
          .where(inArray(lessonQaReplies.threadId, threadIds))
          .orderBy(asc(lessonQaReplies.createdAt))
      : [];

  return threadRows.map((t) => ({
    id: t.thread.id,
    courseId: t.thread.courseId,
    courseTitle: courseTitleMap.get(t.thread.courseId) ?? "Course",
    lessonTitle: t.lessonTitle,
    title: t.thread.title,
    body: t.thread.body,
    authorName: t.authorName,
    isResolved: t.thread.isResolved,
    createdAt: t.thread.createdAt.toLocaleDateString(),
    replies: replyRows
      .filter((r) => r.reply.threadId === t.thread.id)
      .map((r) => ({
        id: r.reply.id,
        authorName: r.authorName,
        body: r.reply.body,
        createdAt: r.reply.createdAt.toLocaleDateString(),
      })),
  }));
}

export async function getInstructorReviews(userId: string) {
  const instructorCourses = await db
    .select({ id: courses.id, title: courses.title })
    .from(courses)
    .where(eq(courses.instructorId, userId));
  const courseIds = instructorCourses.map((c) => c.id);
  if (courseIds.length === 0) return [];

  const titleMap = new Map(instructorCourses.map((c) => [c.id, c.title]));
  const rows = await db
    .select({
      review: courseReviews,
      studentName: user.name,
    })
    .from(courseReviews)
    .innerJoin(user, eq(courseReviews.userId, user.id))
    .where(inArray(courseReviews.courseId, courseIds))
    .orderBy(desc(courseReviews.createdAt));

  return rows.map((r) => ({
    id: r.review.id,
    courseTitle: titleMap.get(r.review.courseId) ?? "Course",
    studentName: r.studentName,
    rating: r.review.rating,
    comment: r.review.comment,
    createdAt: r.review.createdAt.toLocaleDateString(),
  }));
}

export async function getInstructorPayouts(userId: string) {
  const { kpis } = await getInstructorCoursesWithStats(userId);
  const requests = await db
    .select()
    .from(payoutRequests)
    .where(eq(payoutRequests.instructorId, userId))
    .orderBy(desc(payoutRequests.requestedAt));

  const withdrawn = requests
    .filter((r) => r.status === "settled")
    .reduce((s, r) => s + r.amountEtb, 0);
  const pending = requests
    .filter((r) => r.status === "pending")
    .reduce((s, r) => s + r.amountEtb, 0);

  return {
    totalEarnedEtb: kpis.totalRevenueETB,
    withdrawnEtb: withdrawn,
    pendingEtb: pending,
    availableBalanceEtb: Math.max(0, kpis.totalRevenueETB - withdrawn - pending),
    requests: requests.map((r) => ({
      id: r.id,
      amountEtb: r.amountEtb,
      channel: r.channel,
      status: r.status,
      transactionRefId: r.transactionRefId,
      notes: r.notes,
      requestedAt: r.requestedAt.toLocaleDateString(),
      settledAt: r.settledAt?.toLocaleDateString() ?? null,
    })),
  };
}

export async function getInstructorCourseForEditor(
  userId: string,
  courseId: string,
  userRole?: string | null
) {
  const [course] = await db
    .select()
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1);
  if (!course || (userRole !== "admin" && course.instructorId !== userId)) {
    return null;
  }

  const mods = await db
    .select()
    .from(courseModules)
    .where(eq(courseModules.courseId, courseId))
    .orderBy(asc(courseModules.sortOrder));
  const modIds = mods.map((m) => m.id);
  const lessonRows =
    modIds.length > 0
      ? await db
          .select()
          .from(lessons)
          .where(inArray(lessons.moduleId, modIds))
          .orderBy(asc(lessons.sortOrder))
      : [];
  const quizRows = await db
    .select()
    .from(quizzes)
    .where(eq(quizzes.courseId, courseId));
  const quizIds = quizRows.map((q) => q.id);
  const questionRows =
    quizIds.length > 0
      ? await db
          .select()
          .from(quizQuestions)
          .where(inArray(quizQuestions.quizId, quizIds))
          .orderBy(asc(quizQuestions.sortOrder))
      : [];

  return { course, mods, lessonRows, quizRows, questionRows };
}

export async function getInstructorProfileData(userId: string) {
  const [[u], [app]] = await Promise.all([
    db.select().from(user).where(eq(user.id, userId)).limit(1),
    db
      .select()
      .from(instructorApplications)
      .where(eq(instructorApplications.userId, userId))
      .limit(1),
  ]);
  return { user: u ?? null, application: app ?? null };
}
