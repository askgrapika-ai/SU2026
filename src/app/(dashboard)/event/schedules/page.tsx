import React from "react";
import { CalendarDays } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function CompetitionSchedulingPage() {
  return (
    <PlaceholderPage
      title="Competition Scheduling"
      description="Plan start and end times for all competitions across active venues."
      phaseNumber={7}
      phaseName="Event Days & Multi-Venue Scheduling"
      icon={CalendarDays}
      subfeatures={["Schedule Timeline View", "Venue-Wise Schedule", "Auto-Recalculate T-10m Cutoffs", "Conflict Warnings"]}
    />
  );
}
