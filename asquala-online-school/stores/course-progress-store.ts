import { create } from "zustand";

interface CourseProgressState {
  // Completed Lessons Tracking
  completedLessonIds: string[];
  markLessonComplete: (lessonId: string) => void;
  markLessonIncomplete: (lessonId: string) => void;
  toggleLessonCompletion: (lessonId: string) => void;
  isLessonCompleted: (lessonId: string) => boolean;

  // Enrolled Courses Tracking
  enrolledCourseSlugs: string[];
  enrollInCourse: (slug: string) => void;
  isCourseEnrolled: (slug: string) => boolean;

  // Personal Lesson Notes
  lessonNotes: Record<string, string>; // lessonId -> markdown content
  saveLessonNote: (lessonId: string, note: string) => void;
  getLessonNote: (lessonId: string) => string;
}

export const useCourseProgressStore = create<CourseProgressState>((set, get) => ({
  // Populated at runtime from database (no seeded mock progress)
  completedLessonIds: [],

  markLessonComplete: (lessonId) =>
    set((state) => ({
      completedLessonIds: state.completedLessonIds.includes(lessonId)
        ? state.completedLessonIds
        : [...state.completedLessonIds, lessonId],
    })),

  markLessonIncomplete: (lessonId) =>
    set((state) => ({
      completedLessonIds: state.completedLessonIds.filter((id) => id !== lessonId),
    })),

  toggleLessonCompletion: (lessonId) =>
    set((state) => {
      const exists = state.completedLessonIds.includes(lessonId);
      return {
        completedLessonIds: exists
          ? state.completedLessonIds.filter((id) => id !== lessonId)
          : [...state.completedLessonIds, lessonId],
      };
    }),

  isLessonCompleted: (lessonId) => {
    return get().completedLessonIds.includes(lessonId);
  },

  // Populated at runtime from database (no seeded mock enrollments)
  enrolledCourseSlugs: [],

  enrollInCourse: (slug) =>
    set((state) => ({
      enrolledCourseSlugs: state.enrolledCourseSlugs.includes(slug)
        ? state.enrolledCourseSlugs
        : [...state.enrolledCourseSlugs, slug],
    })),

  isCourseEnrolled: (slug) => {
    return get().enrolledCourseSlugs.includes(slug);
  },

  // Notes state (loaded per lesson from database)
  lessonNotes: {},

  saveLessonNote: (lessonId, note) =>
    set((state) => ({
      lessonNotes: {
        ...state.lessonNotes,
        [lessonId]: note,
      },
    })),

  getLessonNote: (lessonId) => {
    return get().lessonNotes[lessonId] || "";
  },
}));
