import React from "react";
import { Settings } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function SettingsPage() {
  return (
    <PlaceholderPage
      title="System Settings"
      description="Configure global parameters, festival dates, registration cutoff buffers, and database maintenance."
      phaseNumber={14}
      phaseName="End-to-End System Audit & Deployment"
      icon={Settings}
      subfeatures={[
        "Event Configuration (Dates, Timings, Timezone: IST)",
        "Registration Rules (10-minute cutoff, grace window)",
        "Public LED Display Settings",
        "Database Backup, Sync & Archival",
      ]}
    />
  );
}
