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

export interface StoredEducationRecord {
  id: string;
  degree: string;
  institution: string;
  fieldOfStudy: string;
  graduationYear: number;
  documentUrl?: string;
  documentName?: string;
  isVerified?: boolean;
}

export interface StoredExperienceRecord {
  id: string;
  role: string;
  organization: string;
  yearsOfExperience: number;
  isTeachingRole: boolean;
  description: string;
}

export interface StoredCertificateRecord {
  id: string;
  title: string;
  issuingOrganization: string;
  issueDate: string;
  credentialId?: string;
  documentUrl?: string;
  documentName?: string;
  isVerified?: boolean;
}

export const studentProfiles = pgTable("student_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  headline: text("headline").default("").notNull(),
  bio: text("bio").default("").notNull(),
  targetSkills: jsonb("target_skills").$type<string[]>().default([]).notNull(),
  weeklyHoursGoal: integer("weekly_hours_goal").default(8).notNull(),
  reminderDays: jsonb("reminder_days")
    .$type<string[]>()
    .default(["Mon", "Wed", "Fri"])
    .notNull(),
  reminderTime: text("reminder_time").default("19:00").notNull(),
  notifyAnnouncements: boolean("notify_announcements").default(true).notNull(),
  notifyDeadlines: boolean("notify_deadlines").default(true).notNull(),
  notifyWeeklyDigest: boolean("notify_weekly_digest").default(true).notNull(),
  notifyNewCourses: boolean("notify_new_courses").default(false).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const instructorApplications = pgTable(
  "instructor_applications",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    phone: text("phone").default("").notNull(),
    headline: text("headline").default("").notNull(),
    bio: text("bio").default("").notNull(),
    websiteUrl: text("website_url"),
    linkedinUrl: text("linkedin_url"),
    githubUrl: text("github_url"),
    primarySubject: text("primary_subject").default("").notNull(),
    targetAudience: text("target_audience").default("").notNull(),
    status: text("status").default("under_review").notNull(), // 'draft' | 'under_review' | 'action_required' | 'approved' | 'rejected'
    reviewNotes: text("review_notes"),
    sampleYoutubeUrl: text("sample_youtube_url"),
    education: jsonb("education")
      .$type<StoredEducationRecord[]>()
      .default([])
      .notNull(),
    experience: jsonb("experience")
      .$type<StoredExperienceRecord[]>()
      .default([])
      .notNull(),
    certifications: jsonb("certifications")
      .$type<StoredCertificateRecord[]>()
      .default([])
      .notNull(),
    submittedAt: timestamp("submitted_at").defaultNow().notNull(),
    reviewedAt: timestamp("reviewed_at"),
    reviewedBy: text("reviewed_by").references(() => user.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("instructor_applications_status_idx").on(table.status),
    index("instructor_applications_reviewed_by_idx").on(table.reviewedBy),
  ]
);
