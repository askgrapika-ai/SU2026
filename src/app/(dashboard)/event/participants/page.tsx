import React from "react";
import { CalendarDays } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function ParticipantAllocationPage() {
  return (
    <PlaceholderPage
      title="Participant Allocation"
      description="Route participants and groups to assigned performance venues."
      phaseNumber={7}
      phaseName="Event Days & Multi-Venue Scheduling"
      icon={CalendarDays}
      subfeatures={["Batch Routing", "Token Queue Management", "Venue Capacity Tracking"]}
    />
  );
}
