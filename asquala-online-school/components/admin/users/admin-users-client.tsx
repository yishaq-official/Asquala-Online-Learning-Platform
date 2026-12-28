"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toggleUserSuspension, updateUserRole } from "@/modules/admin/actions";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  enrollmentsCount: number;
  coursesCount: number;
  joinedAt: string;
}

export function AdminUsersClient({
  rows,
  currentUserId,
}: {
  rows: AdminUserRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const changeRole = async (id: string, role: "student" | "instructor" | "admin") => {
    setBusyId(id);
    setMsg(null);
    try {
      await updateUserRole(id, role);
      setMsg("User role updated.");
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed to update role.");
    } finally {
      setBusyId(null);
    }
  };

  const toggleStatus = async (id: string) => {
    setBusyId(id);
    setMsg(null);
    try {
      await toggleUserSuspension(id);
      setMsg("User status updated.");
      router.refresh();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {msg && <p className="text-xs font-semibold text-primary">{msg}</p>}
      <div className="bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border text-muted-foreground bg-secondary/30">
            <tr>
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Activity</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {rows.map((u) => {
              const isSelf = u.id === currentUserId;
              return (
                <tr key={u.id}>
                  <td className="py-3 px-4">
                    <p className="font-bold text-foreground">{u.name}</p>
                    <p className="text-muted-foreground">{u.email}</p>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      disabled={busyId === u.id || isSelf}
                      value={u.role}
                      onChange={(e) =>
                        changeRole(u.id, e.target.value as "student" | "instructor" | "admin")
                      }
                      className="rounded-lg border border-border bg-background px-2 py-1 text-xs"
                    >
                      <option value="student">student</option>
                      <option value="instructor">instructor</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 capitalize">{u.status}</td>
                  <td className="py-3 px-4 text-muted-foreground">
                    {u.enrollmentsCount} enrolled • {u.coursesCount} courses
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === u.id || isSelf}
                      onClick={() => toggleStatus(u.id)}
                      className="text-xs"
                    >
                      {u.status === "suspended" ? "Reactivate" : "Suspend"}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
