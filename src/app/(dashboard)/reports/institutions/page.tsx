import React from "react";
import { BarChart3 } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function InstitutionReportsHubPage() {
  return (
    <PlaceholderPage
      title="Institution Ledgers"
      description="School and college performance, attendance, and student volume reports."
      phaseNumber={12}
      phaseName="Analytics Dashboard & Multi-Format Reporting"
      icon={BarChart3}
      subfeatures={["School vs College Ledgers", "Branch Participation", "Institution Summary Certificates"]}
    />
  );
}
