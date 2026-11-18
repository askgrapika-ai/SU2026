import React from "react";
import { BarChart3 } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function StudentLedgerReportsPage() {
  return (
    <PlaceholderPage
      title="Student Enrollment Ledgers"
      description="Detailed exports of all enrolled students mapped to registered competitions."
      phaseNumber={12}
      phaseName="Analytics Dashboard & Multi-Format Reporting"
      icon={BarChart3}
      subfeatures={["Master Student Export", "Category Distribution", "Class Ledgers"]}
    />
  );
}
