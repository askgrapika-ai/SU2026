import React from "react";
import { ShieldCheck } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function UserManagementPage() {
  return (
    <PlaceholderPage
      title="User Management & RBAC"
      description="Manage organization member accounts, assigned security roles, and system audit logs."
      phaseNumber={2}
      phaseName="Authentication & Role-Based Access Control"
      icon={ShieldCheck}
      subfeatures={[
        "Organization Member Directory",
        "6 Roles (Super Admin to Viewer)",
        "Role-Based Route Access Control",
        "PostgreSQL Row Level Security (RLS)",
        "Immutable Administrative Activity Logs",
      ]}
    />
  );
}
