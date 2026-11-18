import React from "react";
import { Radio } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function LiveManagementPage() {
  return (
    <PlaceholderPage
      title="Live Operations Management"
      description="Real-time competition orchestration, registration cutoffs, live announcements, and LED display controls."
      phaseNumber={9}
      phaseName="Live Competition Control & State Machine"
      icon={Radio}
      subfeatures={[
        "Live Competition Control (Start, Pause, Resume, Complete)",
        "T-10m Registration Cutoff Automation & Admin Overrides",
        "Live Public Announcement Broadcast",
        "LED Display Screen Sync (Supabase Realtime)",
        "Zero Public PII Leak Guarantee",
      ]}
    />
  );
}
