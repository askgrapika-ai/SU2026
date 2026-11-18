import React from "react";
import { ShieldCheck } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function RolesAndPermissionsPage() {
  return (
    <PlaceholderPage
      title="Roles & Permissions Matrix"
      description="Configure role scopes for Super Admin, Admin, Registration Team, Venue Coordinator, Data Entry, and Viewer."
      phaseNumber={2}
      phaseName="Authentication & Permissions"
      icon={ShieldCheck}
      subfeatures={["Permission Grant Matrix", "Role Assignments", "Access Scopes"]}
    />
  );
}
