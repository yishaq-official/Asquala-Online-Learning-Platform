import React from "react";
import { requireRole } from "@/modules/auth/guards";
import { AdminShell } from "@/components/admin/layout/admin-shell";

export default async function AdminConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole(["admin"], "/admin/login", "/student/dashboard");
  return <AdminShell>{children}</AdminShell>;
}
