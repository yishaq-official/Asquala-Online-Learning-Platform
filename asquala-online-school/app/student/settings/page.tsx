import * as React from "react";
import { requireSession } from "@/modules/auth/guards";
import { getStudentProfileAndPreferences } from "@/modules/queries/student";
import { listActiveSessions } from "@/modules/learning/actions";
import { StudentSettingsClient } from "@/components/student/settings/student-settings-client";

export default async function StudentSettingsPage() {
  const session = await requireSession("/login");
  const [{ profile, preferences }, activeSessions] = await Promise.all([
    getStudentProfileAndPreferences(session.user.id),
    listActiveSessions(),
  ]);

  return (
    <StudentSettingsClient
      initialProfile={profile}
      initialPreferences={preferences}
      sessions={activeSessions.map((s) => ({
        id: s.id,
        userAgent: s.userAgent,
        ipAddress: s.ipAddress,
        createdAt: s.createdAt.toISOString(),
        isCurrent: s.isCurrent,
      }))}
    />
  );
}
