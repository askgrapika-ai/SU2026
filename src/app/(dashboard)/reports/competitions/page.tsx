import React from "react";
import { BarChart3 } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function CompetitionReportsHubPage() {
  return (
    <PlaceholderPage
      title="Competition Reports"
      description="Roster sheets, scoring ledgers, and participant attendance per competition."
      phaseNumber={12}
      phaseName="Analytics Dashboard & Multi-Format Reporting"
      icon={BarChart3}
      subfeatures={["14 Competition Sheets", "Individual vs Group Stats", "Printable Judge Sheets"]}
    />
  );
}
