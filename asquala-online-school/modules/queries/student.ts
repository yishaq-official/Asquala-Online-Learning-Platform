import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  certificates,
  courseAnnouncements,
  courseModules,
  courseReviews,
  courses,
  enrollments,
  lessonProgress,
  lessons,
  quizAttempts,
  quizQuestions,
  quizzes,
  studentProfiles,
  user,
} from "@/db/schema";
import { canAccessCourseContent } from "@/modules/auth/access";
import type {
  CourseAnnouncement,
  CourseCatalogItem,
  CourseCategory,
  CourseDetail,
  DifficultyLevel,
  EnrolledCourseItem,
  JumpBackInItem,
  LearningPreferences,
  StudentQuizDetail,
  StudentProfile,
  StudentStats,
  CertificateItem,
  CertificateStatus,
} from "@/types/student";

function mapDifficulty(level: string): DifficultyLevel {
  if (level === "Intermediate") return "Intermediate";
  if (level === "Advanced") return "Advanced";
  return "Beginner";
}

function mapCategory(name: string | null | undefined): CourseCategory {
  const allowed: CourseCategory[] = [
    "Web Development",
    "Backend & DB",
    "Mobile Apps",
    "UI/UX Design",
    "Cloud & DevOps",
    "Data Science",
  ];
  return allowed.includes(name as CourseCategory)
    ? (name as CourseCategory)
    : "Web Development";
}

function computeStreakDays(dates: Date[]): number {
  if (dates.length === 0) return 0;
  const uniqueDays = new Set(
    dates.map((d) => d.toISOString().slice(0, 10))
  );
  let streak = 0;
  const cursor = new Date();
  // Allow streak to continue if user completed a lesson today or yesterday
  const todayKey = cursor.toISOString().slice(0, 10);
  if (!uniqueDays.has(todayKey)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!uniqueDays.has(cursor.toISOString().slice(0, 10))) {
      return 0;
    }
  }
  while (uniqueDays.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export async function getStudentStreakDays(userId: string): Promise<number> {
  const rows = await db
    .select({ completedAt: lessonProgress.completedAt })
    .from(lessonProgress)
    .where(eq(lessonProgress.userId, userId));
  return computeStreakDays(rows.map((r) => r.completedAt));
}

export async function getStudentDashboardData(userId: string) {
  const [userEnrollments, userProgress, userCerts, [profile]] =
    await Promise.all([
      db
        .select({
          enrollment: enrollments,
          course: courses,
          categoryName: categories.name,
          instructorName: user.name,
        })
        .from(enrollments)
        .innerJoin(courses, eq(enrollments.courseId, courses.id))
        .leftJoin(categories, eq(courses.categoryId, categories.id))
        .innerJoin(user, eq(courses.instructorId, user.id))
        .where(eq(enrollments.userId, userId))
        .orderBy(desc(enrollments.lastAccessedAt)),
      db
        .select({
          lessonId: lessonProgress.lessonId,
          completedAt: lessonProgress.completedAt,
          durationMinutes: lessons.durationMinutes,
        })
        .from(lessonProgress)
        .innerJoin(lessons, eq(lessonProgress.lessonId, lessons.id))
        .where(eq(lessonProgress.userId, userId)),
      db
        .select()
        .from(certificates)
        .where(eq(certificates.userId, userId)),
      db
        .select()
        .from(studentProfiles)
        .where(eq(studentProfiles.userId, userId))
        .limit(1),
    ]);

  const completedSet = new Set(userProgress.map((p) => p.lessonId));
  const certByCourseId = new Map(userCerts.map((c) => [c.courseId, c.id]));

  const courseIds = userEnrollments.map((e) => e.course.id);
  const allModules =
    courseIds.length > 0
      ? await db
          .select()
          .from(courseModules)
          .where(inArray(courseModules.courseId, courseIds))
          .orderBy(asc(courseModules.sortOrder))
      : [];
  const moduleIds = allModules.map((m) => m.id);
  const allLessons =
    moduleIds.length > 0
      ? await db
          .select()
          .from(lessons)
          .where(inArray(lessons.moduleId, moduleIds))
          .orderBy(asc(lessons.sortOrder))
      : [];

  const modulesByCourse = new Map<string, typeof allModules>();
  for (const mod of allModules) {
    const arr = modulesByCourse.get(mod.courseId) ?? [];
    arr.push(mod);
    modulesByCourse.set(mod.courseId, arr);
  }
  const lessonsByModule = new Map<string, typeof allLessons>();
  for (const les of allLessons) {
    const arr = lessonsByModule.get(les.moduleId) ?? [];
    arr.push(les);
    lessonsByModule.set(les.moduleId, arr);
  }

  let jumpBackIn: JumpBackInItem | null = null;
  const enrolledCourses: EnrolledCourseItem[] = userEnrollments.map((row) => {
    const mods = modulesByCourse.get(row.course.id) ?? [];
    const courseLessons: { lesson: (typeof allLessons)[number]; moduleTitle: string }[] = [];
    for (const mod of mods) {
      for (const les of lessonsByModule.get(mod.id) ?? []) {
        courseLessons.push({ lesson: les, moduleTitle: mod.title });
      }
    }
    const totalLessons = courseLessons.length;
    const completedLessons = courseLessons.filter((l) =>
      completedSet.has(l.lesson.id)
    ).length;
    const progressPercentage =
      totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
    const nextItem = courseLessons.find((l) => !completedSet.has(l.lesson.id));
    const isCompleted = totalLessons > 0 && completedLessons === totalLessons;

    if (!jumpBackIn && nextItem) {
      jumpBackIn = {
        courseTitle: row.course.title,
        courseSlug: row.course.slug,
        moduleTitle: nextItem.moduleTitle,
        lessonTitle: nextItem.lesson.title,
        lessonId: nextItem.lesson.id,
        progressPercentage,
        durationMinutesRemaining: nextItem.lesson.durationMinutes,
        thumbnailUrl:
          row.course.thumbnailUrl ||
          "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=80",
      };
    }

    return {
      courseId: row.course.id,
      slug: row.course.slug,
      title: row.course.title,
      thumbnailUrl:
        row.course.thumbnailUrl ||
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=80",
      category: mapCategory(row.categoryName),
      instructorName: row.instructorName,
      lastAccessedAt: row.enrollment.lastAccessedAt.toISOString(),
      completedLessons,
      totalLessons,
      progressPercentage,
      nextLessonId: nextItem?.lesson.id,
      nextLessonTitle: nextItem?.lesson.title,
      isCompleted,
      certificateId: certByCourseId.get(row.course.id),
    };
  });

  const totalMinutes = userProgress.reduce((s, p) => s + p.durationMinutes, 0);
  const weekAgo = new Date();
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 7);
  const weekMinutes = userProgress
    .filter((p) => p.completedAt >= weekAgo)
    .reduce((s, p) => s + p.durationMinutes, 0);

  const stats: StudentStats = {
    enrolledCoursesCount: enrolledCourses.length,
    totalHoursLearned: Math.round((totalMinutes / 60) * 10) / 10,
    currentStreakDays: computeStreakDays(userProgress.map((p) => p.completedAt)),
    completedCertificatesCount: userCerts.length,
  };

  return {
    stats,
    jumpBackIn,
    enrolledCourses,
    weeklyCompletedHours: Math.round((weekMinutes / 60) * 10) / 10,
    weeklyGoalHours: profile?.weeklyHoursGoal ?? 5,
  };
}

export async function getStudentCatalogCourses(
  userId: string
): Promise<CourseCatalogItem[]> {
  const [courseRows, enrolledRows, reviewRows] = await Promise.all([
    db
      .select({
        course: courses,
        categoryName: categories.name,
        instructorName: user.name,
        instructorImage: user.image,
      })
      .from(courses)
      .leftJoin(categories, eq(courses.categoryId, categories.id))
      .innerJoin(user, eq(courses.instructorId, user.id))
      .where(eq(courses.status, "published"))
      .orderBy(desc(courses.publishedAt)),
    db
      .select({ courseId: enrollments.courseId })
      .from(enrollments)
      .where(eq(enrollments.userId, userId)),
    db.select().from(courseReviews),
  ]);

  const enrolledSet = new Set(enrolledRows.map((e) => e.courseId));
  const courseIds = courseRows.map((r) => r.course.id);

  const modRows =
    courseIds.length > 0
      ? await db
          .select()
          .from(courseModules)
          .where(inArray(courseModules.courseId, courseIds))
      : [];
  const modIds = modRows.map((m) => m.id);
  const lessonRows =
    modIds.length > 0
      ? await db
          .select({
            moduleId: lessons.moduleId,
            durationMinutes: lessons.durationMinutes,
          })
          .from(lessons)
          .where(inArray(lessons.moduleId, modIds))
      : [];

  const modToCourse = new Map(modRows.map((m) => [m.id, m.courseId]));
  const statsByCourse = new Map<string, { count: number; minutes: number }>();
  for (const l of lessonRows) {
    const cid = modToCourse.get(l.moduleId);
    if (!cid) continue;
    const prev = statsByCourse.get(cid) ?? { count: 0, minutes: 0 };
    prev.count += 1;
    prev.minutes += l.durationMinutes;
    statsByCourse.set(cid, prev);
  }

  return courseRows.map((row) => {
    const st = statsByCourse.get(row.course.id) ?? { count: 0, minutes: 0 };
    const reviews = reviewRows.filter((r) => r.courseId === row.course.id);
    const avgRating =
      reviews.length > 0
        ? Math.round(
            (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10
          ) / 10
        : 0;

    return {
      id: row.course.id,
      slug: row.course.slug,
      title: row.course.title,
      summary: row.course.summary || row.course.subtitle,
      thumbnailUrl:
        row.course.thumbnailUrl ||
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=80",
      category: mapCategory(row.categoryName),
      level: mapDifficulty(row.course.level),
      durationHours: Math.max(1, Math.round(st.minutes / 60)),
      lessonsCount: st.count,
      rating: avgRating,
      reviewCount: reviews.length,
      instructor: {
        name: row.instructorName,
        role: "Instructor",
        avatarUrl: row.instructorImage ?? undefined,
      },
      isEnrolled: enrolledSet.has(row.course.id),
      price: row.course.isPaid ? `ETB ${row.course.priceEtb}` : "Free",
    };
  });
}

export async function getStudentCourseDetailBySlug(
  userId: string,
  slug: string
): Promise<{
  course: CourseDetail;
  announcements: CourseAnnouncement[];
  completedLessonIds: string[];
  courseQuizzes: {
    id: string;
    title: string;
    passingScorePercent: number;
    bestScorePercent: number | null;
    passed: boolean;
  }[];
  certificate: {
    status: CertificateStatus;
    verificationCode: string;
    reviewNote: string | null;
    gradePercent: number;
  } | null;
  isEnrolled: boolean;
} | null> {
  const [row] = await db
    .select({
      course: courses,
      categoryName: categories.name,
      instructorName: user.name,
      instructorImage: user.image,
    })
    .from(courses)
    .leftJoin(categories, eq(courses.categoryId, categories.id))
    .innerJoin(user, eq(courses.instructorId, user.id))
    .where(and(eq(courses.slug, slug), eq(courses.status, "published")))
    .limit(1);

  if (!row) return null;

  const [mods, enrollmentRows, reviewRows, announcementRows] =
    await Promise.all([
      db
        .select()
        .from(courseModules)
        .where(eq(courseModules.courseId, row.course.id))
        .orderBy(asc(courseModules.sortOrder)),
      db
        .select()
        .from(enrollments)
        .where(
          and(
            eq(enrollments.userId, userId),
            eq(enrollments.courseId, row.course.id)
          )
        )
        .limit(1),
      db
        .select()
        .from(courseReviews)
        .where(eq(courseReviews.courseId, row.course.id)),
      db
        .select({
          announcement: courseAnnouncements,
          authorName: user.name,
        })
        .from(courseAnnouncements)
        .innerJoin(user, eq(courseAnnouncements.authorId, user.id))
        .where(eq(courseAnnouncements.courseId, row.course.id))
        .orderBy(desc(courseAnnouncements.createdAt)),
    ]);

  const modIds = mods.map((m) => m.id);
  const lessonRows =
    modIds.length > 0
      ? await db
          .select()
          .from(lessons)
          .where(inArray(lessons.moduleId, modIds))
          .orderBy(asc(lessons.sortOrder))
      : [];

  const lessonIds = lessonRows.map((l) => l.id);
  const progressRows =
    lessonIds.length > 0
      ? await db
          .select({ lessonId: lessonProgress.lessonId })
          .from(lessonProgress)
          .where(
            and(
              eq(lessonProgress.userId, userId),
              inArray(lessonProgress.lessonId, lessonIds)
            )
          )
      : [];

  const completedLessonIds = progressRows.map((p) => p.lessonId);
  const enrollmentId = enrollmentRows[0]?.id ?? null;

  const [courseQuizRows, certRows] = await Promise.all([
    db
      .select({
        id: quizzes.id,
        title: quizzes.title,
        passingScorePercent: quizzes.passingScorePercent,
      })
      .from(quizzes)
      .where(eq(quizzes.courseId, row.course.id)),
    enrollmentId
      ? db
          .select({
            status: certificates.status,
            verificationCode: certificates.verificationCode,
            reviewNote: certificates.reviewNote,
            gradePercent: certificates.gradePercent,
          })
          .from(certificates)
          .where(eq(certificates.enrollmentId, enrollmentId))
          .limit(1)
      : Promise.resolve([]),
  ]);

  const quizIds = courseQuizRows.map((q) => q.id);
  const attemptRows =
    quizIds.length > 0
      ? await db
          .select({
            quizId: quizAttempts.quizId,
            scorePercent: quizAttempts.scorePercent,
            passed: quizAttempts.passed,
          })
          .from(quizAttempts)
          .where(
            and(
              eq(quizAttempts.userId, userId),
              inArray(quizAttempts.quizId, quizIds)
            )
          )
      : [];

  const courseQuizzes = courseQuizRows.map((q) => {
    const qAttempts = attemptRows.filter((a) => a.quizId === q.id);
    const bestScorePercent =
      qAttempts.length > 0
        ? Math.max(...qAttempts.map((a) => a.scorePercent))
        : null;
    return {
      ...q,
      bestScorePercent,
      passed: qAttempts.some((a) => a.passed),
    };
  });

  const certificate = certRows[0]
    ? {
        status: certRows[0].status as CertificateStatus,
        verificationCode: certRows[0].verificationCode,
        reviewNote: certRows[0].reviewNote,
        gradePercent: certRows[0].gradePercent,
      }
    : null;

  const totalMinutes = lessonRows.reduce((s, l) => s + l.durationMinutes, 0);
  const avgRating =
    reviewRows.length > 0
      ? Math.round(
          (reviewRows.reduce((s, r) => s + r.rating, 0) / reviewRows.length) *
            10
        ) / 10
      : 0;

  return {
    isEnrolled: enrollmentRows.length > 0,
    completedLessonIds,
    courseQuizzes,
    certificate,
    announcements: announcementRows.map((a) => ({
      id: a.announcement.id,
      title: a.announcement.title,
      content: a.announcement.content,
      date: a.announcement.createdAt.toISOString(),
      authorName: a.authorName,
      isPinned: a.announcement.isPinned,
    })),
    course: {
      id: row.course.id,
      slug: row.course.slug,
      title: row.course.title,
      summary: row.course.summary || row.course.subtitle,
      description: row.course.description || row.course.summary,
      thumbnailUrl:
        row.course.thumbnailUrl ||
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=80",
      category: mapCategory(row.categoryName),
      level: mapDifficulty(row.course.level),
      durationHours: Math.max(1, Math.round(totalMinutes / 60)),
      lessonsCount: lessonRows.length,
      rating: avgRating,
      reviewCount: reviewRows.length,
      instructor: {
        name: row.instructorName,
        role: "Instructor",
        avatarUrl: row.instructorImage ?? undefined,
      },
      isEnrolled: enrollmentRows.length > 0,
      price: row.course.isPaid ? `ETB ${row.course.priceEtb}` : "Free",
      whatYouWillLearn: row.course.whatYouWillLearn,
      prerequisites: row.course.prerequisites,
      certificateAvailable: row.course.certificateAvailable,
      lastUpdated: row.course.updatedAt.toLocaleDateString(),
      language: row.course.language,
      modules: mods.map((m) => ({
        id: m.id,
        title: m.title,
        order: m.sortOrder,
        lessons: lessonRows
          .filter((l) => l.moduleId === m.id)
          .map((l) => ({
            id: l.id,
            title: l.title,
            order: l.sortOrder,
            durationMinutes: l.durationMinutes,
            type: l.type as "video" | "reading" | "quiz",
            isPreview: l.isPreview,
            videoUrl: l.youtubeUrl ?? l.youtubeVideoId ?? undefined,
            readingContent: l.readingMarkdown ?? undefined,
            quizId: l.quizId ?? undefined,
            resources: l.resources,
          })),
      })),
    },
  };
}

export async function getStudentQuizById(
  quizId: string,
  userId: string,
  userRole?: string | null
): Promise<StudentQuizDetail | null> {
  const [quizRow] = await db
    .select({
      quiz: quizzes,
      courseTitle: courses.title,
      courseSlug: courses.slug,
    })
    .from(quizzes)
    .innerJoin(courses, eq(quizzes.courseId, courses.id))
    .where(eq(quizzes.id, quizId))
    .limit(1);

  if (!quizRow) return null;

  const allowed = await canAccessCourseContent(
    userId,
    userRole,
    quizRow.quiz.courseId
  );
  if (!allowed) return null;

  const qs = await db
    .select({
      id: quizQuestions.id,
      questionText: quizQuestions.questionText,
      codeSnippet: quizQuestions.codeSnippet,
      options: quizQuestions.options,
    })
    .from(quizQuestions)
    .where(eq(quizQuestions.quizId, quizId))
    .orderBy(asc(quizQuestions.sortOrder));

  return {
    id: quizRow.quiz.id,
    title: quizRow.quiz.title,
    courseTitle: quizRow.courseTitle,
    courseSlug: quizRow.courseSlug,
    moduleTitle: "Assessment",
    durationMinutes: quizRow.quiz.durationMinutes,
    passingScorePercentage: quizRow.quiz.passingScorePercent,
    questions: qs.map((q) => ({
      id: q.id,
      questionText: q.questionText,
      codeSnippet: q.codeSnippet ?? undefined,
      options: q.options,
    })),
  };
}

export async function getStudentCertificates(
  userId: string
): Promise<CertificateItem[]> {
  const rows = await db
    .select({
      cert: certificates,
      courseTitle: courses.title,
      courseSlug: courses.slug,
      studentName: user.name,
      instructorId: courses.instructorId,
    })
    .from(certificates)
    .innerJoin(courses, eq(certificates.courseId, courses.id))
    .innerJoin(user, eq(certificates.userId, user.id))
    .where(eq(certificates.userId, userId))
    .orderBy(desc(certificates.requestedAt));

  const instIds = [...new Set(rows.map((r) => r.instructorId))];
  const instRows =
    instIds.length > 0
      ? await db
          .select({ id: user.id, name: user.name })
          .from(user)
          .where(inArray(user.id, instIds))
      : [];
  const instMap = new Map(instRows.map((i) => [i.id, i.name]));

  return rows.map((r) => ({
    id: r.cert.id,
    courseId: r.cert.courseId,
    courseTitle: r.courseTitle,
    courseSlug: r.courseSlug,
    studentName: r.studentName,
    instructorName: instMap.get(r.instructorId) ?? "Asquala Instructor",
    issueDate: r.cert.issuedAt ? r.cert.issuedAt.toLocaleDateString() : "",
    requestedDate: r.cert.requestedAt.toLocaleDateString(),
    verificationCode: r.cert.verificationCode,
    gradePercentage: r.cert.gradePercent,
    withDistinction: r.cert.withDistinction,
    status: r.cert.status as CertificateStatus,
    reviewNote: r.cert.reviewNote,
  }));
}

export async function getStudentProfileAndPreferences(userId: string): Promise<{
  profile: StudentProfile;
  preferences: LearningPreferences;
}> {
  const [[u], [p]] = await Promise.all([
    db.select().from(user).where(eq(user.id, userId)).limit(1),
    db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1),
  ]);

  return {
    profile: {
      name: u?.name ?? "",
      email: u?.email ?? "",
      avatarUrl: u?.image ?? undefined,
      headline: p?.headline ?? "",
      bio: p?.bio ?? "",
      targetSkills: p?.targetSkills ?? [],
    },
    preferences: {
      weeklyHoursGoal: p?.weeklyHoursGoal ?? 5,
      reminderDays: p?.reminderDays ?? ["Mon", "Wed", "Fri"],
      reminderTime: p?.reminderTime ?? "19:00",
      notifyAnnouncements: p?.notifyAnnouncements ?? true,
      notifyDeadlines: p?.notifyDeadlines ?? true,
      notifyWeeklyDigest: p?.notifyWeeklyDigest ?? true,
      notifyNewCourses: p?.notifyNewCourses ?? false,
    },
  };
}
