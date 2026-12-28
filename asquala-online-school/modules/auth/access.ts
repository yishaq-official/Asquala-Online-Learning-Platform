import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, enrollments } from "@/db/schema";

export async function canAccessCourseContent(
  userId: string,
  userRole: string | null | undefined,
  courseId: string
): Promise<boolean> {
  if (userRole === "admin") return true;

  const [course] = await db
    .select({ instructorId: courses.instructorId })
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1);

  if (!course) return false;
  if (course.instructorId === userId) return true;

  const [enrollment] = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(
      and(eq(enrollments.userId, userId), eq(enrollments.courseId, courseId))
    )
    .limit(1);

  return Boolean(enrollment);
}

export async function assertCourseAccess(
  userId: string,
  userRole: string | null | undefined,
  courseId: string,
  message = "You must be enrolled in this course to perform this action."
): Promise<void> {
  const allowed = await canAccessCourseContent(userId, userRole, courseId);
  if (!allowed) {
    throw new Error(message);
  }
}
