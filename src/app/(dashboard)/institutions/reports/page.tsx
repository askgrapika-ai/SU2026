import React from "react";
import { Building2 } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function InstitutionReportsPage() {
  return (
    <PlaceholderPage
      title="Institution Reports"
      description="Analytical summaries of institution participation counts and records."
      phaseNumber={3}
      phaseName="Institution Management"
      icon={Building2}
      subfeatures={["Participation Statistics", "Student Breakdown", "Export Institution Ledger", "PDF Summaries"]}
    />
  );
}
