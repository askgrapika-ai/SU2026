import React from "react";
import { Users } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function StudentReportsPage() {
  return (
    <PlaceholderPage
      title="Student Reports"
      description="Category distribution, institution breakdown, and registration ledgers."
      phaseNumber={12}
      phaseName="Analytics Dashboard & Reporting"
      icon={Users}
      subfeatures={["Category Summaries", "Grade Breakdown", "Export Full Student Master (CSV/XLSX)"]}
    />
  );
}
