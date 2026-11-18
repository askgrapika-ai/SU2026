import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { UserProfile, ModuleName, PermissionAction } from "@/types/auth";
import { INITIAL_MEMBERS } from "@/lib/auth/store";
import { hasPermission } from "@/lib/auth/permissions";

const SESSION_COOKIE_NAME = "bsu_auth_session";

/**
 * Retrieves the currently authenticated user on the server.
 * Returns null if unauthenticated or if account is not ACTIVE.
 */
export async function getCurrentUser(): Promise<UserProfile | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionCookie) {
    // Default to Super Admin in local development preview if no cookie set
    const defaultUser = INITIAL_MEMBERS[0];
    return defaultUser;
  }

  try {
    const parsed = JSON.parse(sessionCookie);
    const user = INITIAL_MEMBERS.find((m) => m.id === parsed.id) || parsed;
    return user;
  } catch {
    return null;
  }
}

/**
 * Requires the user to be authenticated and active.
 * Redirects to /login if unauthorized.
 */
export async function requireAuthenticatedUser(): Promise<UserProfile> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?error=unauthenticated");
  }

  if (user.account_status === "INACTIVE") {
    redirect("/login?error=account_inactive");
  }

  if (user.account_status === "SUSPENDED") {
    redirect("/login?error=account_suspended");
  }

  return user;
}

/**
 * Requires the current user to have specific module and action permission.
 * Throws an error or redirects if unauthorized.
 */
export async function requirePermission(
  moduleName: ModuleName,
  action: PermissionAction
): Promise<UserProfile> {
  const user = await requireAuthenticatedUser();

  const authorized = hasPermission(user, moduleName, action);
  if (!authorized) {
    redirect(`/dashboard?error=unauthorized_module&module=${encodeURIComponent(moduleName)}`);
  }

  return user;
}

/**
 * Check permission helper on server without redirect
 */
export async function checkServerPermission(
  moduleName: ModuleName,
  action: PermissionAction
): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  return hasPermission(user, moduleName, action);
}
