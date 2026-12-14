import { RoleName, UserProfile } from "@/types/auth";

const TOKEN_PRINT_ROLES: RoleName[] = [
  "super_admin",
  "admin",
  "organization_member",
  "registration_team",
  "printing_desk",
];

export function canPrintTokens(user: UserProfile | null | undefined): boolean {
  return Boolean(
    user &&
      user.account_status === "ACTIVE" &&
      TOKEN_PRINT_ROLES.includes(user.role)
  );
}
