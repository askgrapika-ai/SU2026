import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/server";
import { hasTokenPermission } from "@/lib/tokens/access";
import { PermissionAction } from "@/types/auth";
import {
  TokenManagementSection,
  TokenManagementWorkspace,
} from "@/components/tokens/token-management-workspace";

export async function TokenManagementRoutePage({
  section,
  permission,
}: {
  section: TokenManagementSection;
  permission: PermissionAction;
}) {
  const user = await getCurrentUser();
  if (!hasTokenPermission(user, permission)) {
    redirect(`/dashboard?error=unauthorized_module&module=Token%20Management`);
  }

  const permissions: Record<TokenManagementSection, PermissionAction> = {
    dashboard: "view",
    generation: "create",
    assignment: "assign",
    inventory: "view",
    search: "view",
    corrections: "reassign",
    reports: "view",
    settings: "configure",
  };
  const allowedSections = (Object.entries(permissions) as Array<
    [TokenManagementSection, PermissionAction]
  >)
    .filter(([, action]) => hasTokenPermission(user, action))
    .map(([allowedSection]) => allowedSection);

  return (
    <TokenManagementWorkspace
      section={section}
      allowedSections={allowedSections}
      canPrint={hasTokenPermission(user, "print")}
    />
  );
}
