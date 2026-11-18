import React from "react";
import { ClipboardList } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function IndividualRegistrationPage() {
  return (
    <PlaceholderPage
      title="Individual Registration"
      description="Register single participants for eligible solo competitions."
      phaseNumber={5}
      phaseName="Registration Engine"
      icon={ClipboardList}
      subfeatures={["Student Selection", "Competition Eligibility Validation", "Unique REG-2026-XXXXX Generation"]}
    />
  );
}
