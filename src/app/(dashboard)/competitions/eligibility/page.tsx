import React from "react";
import { Trophy } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function EligibilityManagementPage() {
  return (
    <PlaceholderPage
      title="Eligibility Matrix Management"
      description="Configure and fine-tune student category and grade eligibility rules for competitions."
      phaseNumber={6}
      phaseName="Competition Management"
      icon={Trophy}
      subfeatures={["Cross-Category Rules", "Grade Exemption Settings", "Validation Rules Engine"]}
    />
  );
}
