import React from "react";
import { Settings } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function RegistrationSettingsPage() {
  return (
    <PlaceholderPage
      title="Registration Cutoff Rules"
      description="Manage the automated 10-minute cutoff formula and override permissions."
      phaseNumber={8}
      phaseName="Registration Closing Automation"
      icon={Settings}
      subfeatures={["Cutoff Formula Configuration", "Admin Override Permissions", "Warning Time Buffer (5 & 10 mins)"]}
    />
  );
}
