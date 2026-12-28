import React from "react";
import { requireRole } from "@/modules/auth/guards";
import { getInstructorProfileData } from "@/modules/queries/instructor";

export default async function InstructorSettingsPage() {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const { user, application } = await getInstructorProfileData(session.user.id);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Instructor Profile
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Your verified account details and accreditation record.
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <span className="text-xs text-muted-foreground block">Full Name</span>
            <span className="font-semibold text-foreground">{user?.name ?? session.user.name}</span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Email</span>
            <span className="font-semibold text-foreground">{user?.email ?? session.user.email}</span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Role</span>
            <span className="font-semibold capitalize text-primary">{user?.role ?? session.user.role}</span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Application Status</span>
            <span className="font-semibold capitalize text-foreground">
              {application?.status?.replace("_", " ") ?? "No application on file"}
            </span>
          </div>
        </div>
        {application && (
          <div className="pt-4 border-t border-border space-y-2">
            <div>
              <span className="text-xs text-muted-foreground block">Headline</span>
              <p className="font-medium text-foreground">{application.headline || "—"}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Bio</span>
              <p className="text-muted-foreground leading-relaxed">{application.bio || "—"}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
