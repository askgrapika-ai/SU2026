import React from "react";
import { Building2 } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function BranchesPage() {
  return (
    <PlaceholderPage
      title="Branch Management"
      description="Manage institutions operating multiple campus locations."
      phaseNumber={3}
      phaseName="Institution Management"
      icon={Building2}
      subfeatures={["Branch Linking", "Campus Contacts", "Student-Branch Mapping", "Branch Attendance"]}
    />
  );
}
