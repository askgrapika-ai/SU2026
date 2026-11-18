import React from "react";
import { Radio } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function LiveAnnouncementsPage() {
  return (
    <PlaceholderPage
      title="Live Announcements Broadcast"
      description="Publish real-time announcements to the central LED display."
      phaseNumber={9}
      phaseName="Live Competition Control"
      icon={Radio}
      subfeatures={["Urgent Call-Outs", "Schedule Alterations", "Venue Re-routing Alerts", "Broadcast Archive"]}
    />
  );
}
