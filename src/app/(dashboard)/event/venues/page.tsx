import React from "react";
import { CalendarDays } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function VenueManagementPage() {
  return (
    <PlaceholderPage
      title="Venue Management"
      description="Manage Main Stage, Secondary Stage, Halls, and Rooms."
      phaseNumber={7}
      phaseName="Event Days & Multi-Venue Scheduling"
      icon={CalendarDays}
      subfeatures={["Stages & Auditoriums", "Lecture Halls", "Classrooms", "Conflict Detection"]}
    />
  );
}
