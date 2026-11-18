import React from "react";
import { ClipboardList } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function RegistrationsPage() {
  return (
    <PlaceholderPage
      title="Registration Management"
      description="Dual-track registration system handling advance Pre-Registrations and event-day Spot Registrations."
      phaseNumber={5}
      phaseName="Registration Engine & Duplicate Detection"
      icon={ClipboardList}
      subfeatures={[
        "Pre-Registration Flow",
        "Fast Spot Registration Desk",
        "Individual Registration (REG-2026-XXXXX)",
        "Group Registration (Teams with unlimited members)",
        "Strict Duplicate Detection (Same student + school + class + comp)",
        "Allow Same Student for Different Competitions",
      ]}
    />
  );
}
