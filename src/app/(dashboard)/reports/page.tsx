import React from "react";
import { BarChart3 } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function ReportsPage() {
  return (
    <PlaceholderPage
      title="Reports & Analytics"
      description="Comprehensive reporting hub offering exportable ledgers and visual event analytics."
      phaseNumber={12}
      phaseName="Analytics Dashboard & Multi-Format Reporting"
      icon={BarChart3}
      subfeatures={[
        "Student & Institution Participation Ledgers",
        "Competition Enrollment Breakdown",
        "Day-Wise Operational Summaries",
        "Pre-Reg vs Spot Registration Ratios",
        "Export Engine: Excel (XLSX), CSV, and Printable PDF",
      ]}
    />
  );
}
