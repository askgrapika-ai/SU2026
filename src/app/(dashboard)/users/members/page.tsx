import React from "react";
import { ShieldCheck } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function OrganizationMembersPage() {
  return (
    <PlaceholderPage
      title="Organization Members"
      description="Manage Trust member accounts, invitation tokens, and active session statuses."
      phaseNumber={2}
      phaseName="Authentication & Permissions"
      icon={ShieldCheck}
      subfeatures={["Member Directory", "Account Status Toggles", "Invitation Workflow"]}
    />
  );
}
