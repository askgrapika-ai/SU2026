import { hasPermission } from "@/lib/auth/permissions";
import { PermissionAction, UserProfile } from "@/types/auth";

export function hasTokenPermission(
  user: UserProfile | null | undefined,
  action: PermissionAction
): boolean {
  return hasPermission(user, "Token Management", action);
}

export function canPrintTokens(user: UserProfile | null | undefined): boolean {
  return hasTokenPermission(user, "print");
}
