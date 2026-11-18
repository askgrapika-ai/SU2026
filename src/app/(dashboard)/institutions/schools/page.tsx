import React from "react";
import { Building2 } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function SchoolsPage() {
  return (
    <PlaceholderPage
      title="Schools Directory"
      description="List and filter all registered primary and secondary schools."
      phaseNumber={3}
      phaseName="Institution Management"
      icon={Building2}
      subfeatures={["Primary Schools", "High Schools", "Branch Allocation", "Contact Verification"]}
    />
  );
}
