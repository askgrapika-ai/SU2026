import React from "react";
import { CalendarDays } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function EventManagementPage() {
  return (
    <PlaceholderPage
      title="Event & Venue Management"
      description="Orchestrate the 3 festival days, multi-stage venue allocations, and competition schedules."
      phaseNumber={7}
      phaseName="Event Days & Multi-Venue Scheduling"
      icon={CalendarDays}
      subfeatures={[
        "3 Event Days (17, 18, 19 Dec 2026)",
        "Stages, Halls, and Rooms Directory",
        "Automated Venue Collision Prevention",
        "Timeline and Calendar Matrix",
        "Participant Venue Routing",
      ]}
    />
  );
}
