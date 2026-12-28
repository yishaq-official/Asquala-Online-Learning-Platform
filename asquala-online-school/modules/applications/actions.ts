"use server";

import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { instructorApplications } from "@/db/schema";
import { requireSession } from "@/modules/auth/guards";
import { extractYouTubeVideoId } from "@/lib/youtube";

const applicationSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).default(""),
  headline: z.string().trim().min(2).max(160),
  bio: z.string().trim().min(10).max(3000),
  websiteUrl: z.string().trim().optional().nullable(),
  linkedinUrl: z.string().trim().optional().nullable(),
  githubUrl: z.string().trim().optional().nullable(),
  primarySubject: z.string().trim().min(2).max(120),
  targetAudience: z.string().trim().max(200).default(""),
  sampleYoutubeUrl: z.string().trim().optional().nullable(),
  education: z
    .array(
      z.object({
        id: z.string(),
        degree: z.string().trim().min(1),
        institution: z.string().trim().min(1),
        fieldOfStudy: z.string().trim().min(1),
        graduationYear: z.number().int().min(1950).max(2035),
        documentUrl: z.string().optional(),
        documentName: z.string().optional(),
      })
    )
    .min(1),
  experience: z
    .array(
      z.object({
        id: z.string(),
        role: z.string().trim().min(1),
        organization: z.string().trim().min(1),
        yearsOfExperience: z.number().int().min(0).max(60),
        isTeachingRole: z.boolean(),
        description: z.string().max(2000),
      })
    )
    .default([]),
  certifications: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().trim().min(1),
        issuingOrganization: z.string().trim().min(1),
        issueDate: z.string().min(1),
        credentialId: z.string().optional(),
        documentUrl: z.string().optional(),
        documentName: z.string().optional(),
      })
    )
    .default([]),
});

export async function getMyInstructorApplication() {
  const session = await requireSession("/instructor/login");
  const [app] = await db
    .select()
    .from(instructorApplications)
    .where(eq(instructorApplications.userId, session.user.id))
    .limit(1);
  return app ?? null;
}

export async function submitInstructorApplication(
  input: z.input<typeof applicationSchema>
) {
  const session = await requireSession("/instructor/login");
  const parsed = applicationSchema.parse(input);

  if (parsed.sampleYoutubeUrl && !extractYouTubeVideoId(parsed.sampleYoutubeUrl)) {
    throw new Error("Sample audition video must be a valid YouTube URL or video ID.");
  }

  const [existing] = await db
    .select({ status: instructorApplications.status })
    .from(instructorApplications)
    .where(eq(instructorApplications.userId, session.user.id))
    .limit(1);

  if (existing?.status === "approved") {
    throw new Error("Your instructor application has already been approved.");
  }

  const [saved] = await db
    .insert(instructorApplications)
    .values({
      id: `app-${crypto.randomUUID()}`,
      userId: session.user.id,
      fullName: parsed.fullName,
      phone: parsed.phone,
      headline: parsed.headline,
      bio: parsed.bio,
      websiteUrl: parsed.websiteUrl ?? null,
      linkedinUrl: parsed.linkedinUrl ?? null,
      githubUrl: parsed.githubUrl ?? null,
      primarySubject: parsed.primarySubject,
      targetAudience: parsed.targetAudience,
      sampleYoutubeUrl: parsed.sampleYoutubeUrl ?? null,
      education: parsed.education,
      experience: parsed.experience,
      certifications: parsed.certifications,
      status: "under_review",
      submittedAt: new Date(),
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: instructorApplications.userId,
      set: {
        fullName: parsed.fullName,
        phone: parsed.phone,
        headline: parsed.headline,
        bio: parsed.bio,
        websiteUrl: parsed.websiteUrl ?? null,
        linkedinUrl: parsed.linkedinUrl ?? null,
        githubUrl: parsed.githubUrl ?? null,
        primarySubject: parsed.primarySubject,
        targetAudience: parsed.targetAudience,
        sampleYoutubeUrl: parsed.sampleYoutubeUrl ?? null,
        education: parsed.education,
        experience: parsed.experience,
        certifications: parsed.certifications,
        status: "under_review",
        reviewNotes: null,
        submittedAt: new Date(),
        updatedAt: new Date(),
      },
    })
    .returning();

  revalidatePath("/instructor/application-status");
  revalidatePath("/admin/accreditation");
  return saved;
}

export async function resubmitApplicationDocument(
  educationIndex: number,
  documentName: string,
  documentUrl?: string
) {
  const session = await requireSession("/instructor/login");
  const safeName = z.string().trim().min(1).max(200).parse(documentName);

  const [existing] = await db
    .select()
    .from(instructorApplications)
    .where(eq(instructorApplications.userId, session.user.id))
    .limit(1);

  if (!existing) {
    throw new Error("Instructor application not found.");
  }

  if (existing.status !== "action_required") {
    throw new Error("Documents can only be resubmitted when revisions are requested.");
  }

  if (
    !Number.isInteger(educationIndex) ||
    educationIndex < 0 ||
    educationIndex >= existing.education.length
  ) {
    throw new Error("Invalid education entry selected.");
  }

  const nextEducation = existing.education.map((item, idx) =>
    idx === educationIndex
      ? { ...item, documentName: safeName, documentUrl, isVerified: false }
      : item
  );

  const [updated] = await db
    .update(instructorApplications)
    .set({
      education: nextEducation,
      status: "under_review",
      updatedAt: new Date(),
    })
    .where(eq(instructorApplications.id, existing.id))
    .returning();

  revalidatePath("/instructor/application-status");
  revalidatePath("/admin/accreditation");
  return updated;
}
