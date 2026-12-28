import React from "react";
import { requireRole } from "@/modules/auth/guards";
import { getAdminUsers } from "@/modules/queries/admin";
import { AdminUsersClient } from "@/components/admin/users/admin-users-client";

export default async function AdminUsersPage() {
  const session = await requireRole(["admin"], "/admin/login");
  const rows = await getAdminUsers();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          User Directory &amp; Roles
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage registered accounts, roles, and account status.
        </p>
      </div>
      <AdminUsersClient
        currentUserId={session.user.id}
        rows={rows.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          status: u.status,
          enrollmentsCount: u.enrollmentsCount,
          coursesCount: u.coursesCount,
          joinedAt: u.createdAt.toLocaleDateString(),
        }))}
      />
    </div>
  );
}
