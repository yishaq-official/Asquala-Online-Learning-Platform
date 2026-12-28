export type AppRole = "student" | "instructor" | "admin";

export function isSafeRedirect(target: string | null | undefined): target is string {
  if (!target) return false;
  // Allow only same-origin relative paths; reject protocol-relative URLs (//evil.com) and backslashes.
  if (!target.startsWith("/")) return false;
  if (target.startsWith("//")) return false;
  if (target.includes("\\")) return false;
  return true;
}

export function getDashboardForRole(role: string | null | undefined): string {
  if (role === "admin") return "/admin/dashboard";
  if (role === "instructor") return "/instructor/dashboard";
  return "/student/dashboard";
}

export function canAccessPathForRole(
  path: string,
  role: string | null | undefined
): boolean {
  const pathname = path.split("?")[0].split("#")[0];

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return role === "admin";
  }

  if (
    pathname === "/instructor" ||
    (pathname.startsWith("/instructor/") &&
      pathname !== "/instructor/login" &&
      pathname !== "/instructor/apply" &&
      pathname !== "/instructor/application-status")
  ) {
    return role === "instructor";
  }

  return true;
}

export function resolvePostLoginRedirect(
  requested: string | null | undefined,
  role: string | null | undefined
): string {
  if (
    isSafeRedirect(requested) &&
    requested !== "/" &&
    canAccessPathForRole(requested, role)
  ) {
    return requested;
  }
  return getDashboardForRole(role);
}
