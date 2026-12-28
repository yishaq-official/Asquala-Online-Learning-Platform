import React from "react";
import { requireRole } from "@/modules/auth/guards";
import { InstructorShell } from "@/components/instructor/layout/instructor-shell";

export default async function InstructorStudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole(["instructor", "admin"], "/instructor/login", "/student/dashboard");
  return <InstructorShell>{children}</InstructorShell>;
}
