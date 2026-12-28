import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { session as sessionTable, user as userTable } from "@/db/schema";
import { auth } from "@/lib/auth";
import { getDashboardForRole, type AppRole } from "./redirects";

export async function getServerSession() {
  const requestHeaders = await headers();
  return auth.api.getSession({ headers: requestHeaders });
}

export async function requireSession(loginPath = "/login") {
  const session = await getServerSession();
  if (!session?.user) {
    redirect(loginPath);
  }

  const [account] = await db
    .select({ status: userTable.status })
    .from(userTable)
    .where(eq(userTable.id, session.user.id))
    .limit(1);

  if (!account || account.status === "suspended") {
    await db
      .delete(sessionTable)
      .where(eq(sessionTable.userId, session.user.id));
    redirect(loginPath);
  }

  return session;
}

export async function requireRole(
  allowedRoles: AppRole[],
  loginPath = "/login",
  fallbackPath?: string
) {
  const session = await requireSession(loginPath);
  const userRole = (session.user.role ?? "student") as AppRole;
  if (!allowedRoles.includes(userRole)) {
    redirect(fallbackPath ?? getDashboardForRole(userRole));
  }
  return session;
}
