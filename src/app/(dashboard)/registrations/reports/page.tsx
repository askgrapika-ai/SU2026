import React from "react";
import { ClipboardList } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function RegistrationReportsPage() {
  return (
    <PlaceholderPage
      title="Registration Reports"
      description="Analytical breakdowns of pre-registrations vs spot registrations."
      phaseNumber={12}
      phaseName="Analytics Dashboard & Reporting"
      icon={ClipboardList}
      subfeatures={["Pre vs. Spot Comparison", "Day-wise Totals", "CSV/PDF Export Engine"]}
    />
  );
}
