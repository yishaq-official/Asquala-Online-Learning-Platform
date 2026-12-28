import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export interface StoredLessonResource {
  id: string;
  title: string;
  type: "pdf" | "zip" | "github" | "link";
  size?: string;
  url: string;
}

export const categories = pgTable(
  "categories",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull().unique(),
    slug: text("slug").notNull().unique(),
    description: text("description").default("").notNull(),
    iconName: text("icon_name").default("BookOpen").notNull(),
    popularTags: jsonb("popular_tags").$type<string[]>().default([]).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("categories_active_idx").on(table.isActive)]
);

export const courses = pgTable(
  "courses",
  {
    id: text("id").primaryKey(),
    instructorId: text("instructor_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    categoryId: text("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    subtitle: text("subtitle").default("").notNull(),
    summary: text("summary").default("").notNull(),
    description: text("description").default("").notNull(),
    thumbnailUrl: text("thumbnail_url").default("").notNull(),
    promoYoutubeId: text("promo_youtube_id"),
    level: text("level").default("Beginner").notNull(), // 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels'
    language: text("language").default("English").notNull(),
    isPaid: boolean("is_paid").default(false).notNull(),
    priceEtb: integer("price_etb").default(0).notNull(),
    whatYouWillLearn: jsonb("what_you_will_learn")
      .$type<string[]>()
      .default([])
      .notNull(),
    prerequisites: jsonb("prerequisites")
      .$type<string[]>()
      .default([])
      .notNull(),
    certificateAvailable: boolean("certificate_available")
      .default(true)
      .notNull(),
    status: text("status").default("draft").notNull(), // 'draft' | 'pending_review' | 'in_audit' | 'published' | 'revision_requested' | 'rejected' | 'archived'
    statusNote: text("status_note"),
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("courses_instructor_id_idx").on(table.instructorId),
    index("courses_category_id_idx").on(table.categoryId),
    index("courses_status_idx").on(table.status),
  ]
);

export const courseModules = pgTable(
  "course_modules",
  {
    id: text("id").primaryKey(),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("course_modules_course_id_idx").on(table.courseId)]
);

export const quizzes = pgTable(
  "quizzes",
  {
    id: text("id").primaryKey(),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    durationMinutes: integer("duration_minutes").default(15).notNull(),
    passingScorePercent: integer("passing_score_percent").default(70).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("quizzes_course_id_idx").on(table.courseId)]
);

export const quizQuestions = pgTable(
  "quiz_questions",
  {
    id: text("id").primaryKey(),
    quizId: text("quiz_id")
      .notNull()
      .references(() => quizzes.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").default(0).notNull(),
    questionText: text("question_text").notNull(),
    codeSnippet: text("code_snippet"),
    options: jsonb("options")
      .$type<{ id: string; text: string }[]>()
      .default([])
      .notNull(),
    correctOptionId: text("correct_option_id").notNull(),
    explanation: text("explanation").default("").notNull(),
  },
  (table) => [index("quiz_questions_quiz_id_idx").on(table.quizId)]
);

export const lessons = pgTable(
  "lessons",
  {
    id: text("id").primaryKey(),
    moduleId: text("module_id")
      .notNull()
      .references(() => courseModules.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    type: text("type").default("video").notNull(), // 'video' | 'reading' | 'quiz'
    sortOrder: integer("sort_order").default(0).notNull(),
    durationMinutes: integer("duration_minutes").default(10).notNull(),
    isPreview: boolean("is_preview").default(false).notNull(),
    youtubeUrl: text("youtube_url"),
    youtubeVideoId: text("youtube_video_id"),
    readingMarkdown: text("reading_markdown"),
    quizId: text("quiz_id").references(() => quizzes.id, {
      onDelete: "set null",
    }),
    resources: jsonb("resources")
      .$type<StoredLessonResource[]>()
      .default([])
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("lessons_module_id_idx").on(table.moduleId),
    index("lessons_quiz_id_idx").on(table.quizId),
  ]
);
