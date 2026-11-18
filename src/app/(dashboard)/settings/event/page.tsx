import React from "react";
import { Settings } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function EventSettingsPage() {
  return (
    <PlaceholderPage
      title="Event Dates & Global Timings"
      description="Configure festival dates, timezone parameters, and Trust contact information."
      phaseNumber={14}
      phaseName="System Settings"
      icon={Settings}
      subfeatures={["Festival Dates Setup", "Timezone: Asia/Kolkata (IST)", "Official Contact Information"]}
    />
  );
}
