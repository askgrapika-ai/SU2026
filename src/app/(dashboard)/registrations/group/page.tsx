import React from "react";
import { ClipboardList } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function GroupRegistrationPage() {
  return (
    <PlaceholderPage
      title="Group Registration"
      description="Register teams and squads for group cultural competitions."
      phaseNumber={5}
      phaseName="Registration Engine"
      icon={ClipboardList}
      subfeatures={["Team Name & Leader Entry", "Multi-Member Roster", "Single REG-2026-XXXXX per Team", "No Max Team Size Limit"]}
    />
  );
}
