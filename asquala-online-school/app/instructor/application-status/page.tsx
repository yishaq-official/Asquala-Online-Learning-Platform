import { requireSession } from "@/modules/auth/guards";
import { getMyInstructorApplication } from "@/modules/applications/actions";
import { ApplicationStatusClient } from "@/components/instructor/status/application-status-client";
import type {
  InstructorApplication,
  InstructorApplicationStatus,
} from "@/types/instructor";

export default async function ApplicationStatusPage() {
  const session = await requireSession("/instructor/login");
  const record = await getMyInstructorApplication();

  const initialApplication: InstructorApplication | null = record
    ? {
        id: record.id,
        userId: record.userId,
        fullName: record.fullName,
        email: session.user.email,
        phone: record.phone,
        headline: record.headline,
        bio: record.bio,
        websiteUrl: record.websiteUrl ?? undefined,
        linkedinUrl: record.linkedinUrl ?? undefined,
        githubUrl: record.githubUrl ?? undefined,
        primarySubject: record.primarySubject,
        targetAudience: record.targetAudience,
        status: record.status as InstructorApplicationStatus,
        submittedAt: record.submittedAt.toISOString(),
        reviewedAt: record.reviewedAt?.toISOString(),
        reviewNotes: record.reviewNotes ?? undefined,
        education: record.education,
        experience: record.experience,
        certifications: record.certifications,
        sampleVideoUrl: record.sampleYoutubeUrl ?? undefined,
      }
    : null;

  return <ApplicationStatusClient initialApplication={initialApplication} />;
}
