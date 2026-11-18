import React from "react";
import { CalendarDays } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function EventDaysPage() {
  return (
    <PlaceholderPage
      title="Event Days"
      description="Configure event dates and day-wise operational schedules."
      phaseNumber={7}
      phaseName="Event Days & Multi-Venue Scheduling"
      icon={CalendarDays}
      subfeatures={["Day 1: 17 Dec 2026", "Day 2: 18 Dec 2026", "Day 3: 19 Dec 2026", "Day Activation State"]}
    />
  );
}
