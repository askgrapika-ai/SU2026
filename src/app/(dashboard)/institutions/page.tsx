import React from "react";
import { Building2 } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function InstitutionsPage() {
  return (
    <PlaceholderPage
      title="Institution Management"
      description="Manage participating schools, colleges, and branch locations across the festival."
      phaseNumber={3}
      phaseName="Institution Management"
      icon={Building2}
      subfeatures={[
        "Schools Directory",
        "Colleges Directory",
        "Multi-Branch Support",
        "Contact & Principal Directory",
        "Institution Enrollment History",
        "Excel Import/Export for Institutions",
      ]}
    />
  );
}
