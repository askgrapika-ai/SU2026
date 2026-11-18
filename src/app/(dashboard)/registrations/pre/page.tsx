import React from "react";
import { ClipboardList } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function PreRegistrationsPage() {
  return (
    <PlaceholderPage
      title="Pre-Registrations"
      description="Advance registration entries received from institutions prior to event dates."
      phaseNumber={5}
      phaseName="Registration Engine"
      icon={ClipboardList}
      subfeatures={["Bulk School Entries", "Eligibility Verification", "Token Generation"]}
    />
  );
}
