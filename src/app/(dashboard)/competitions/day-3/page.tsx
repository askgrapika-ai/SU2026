import React from "react";
import { Trophy } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function Day3CompetitionsPage() {
  return (
    <PlaceholderPage
      title="Day 3 Competitions (19 Dec 2026)"
      description="Story Telling, Craft Work, Retro Indian Dressing (80's), Elocution, and Inspirational Song Dances."
      phaseNumber={6}
      phaseName="Competition Management"
      icon={Trophy}
      subfeatures={["5 Scheduled Competitions", "Venue Mapping", "Eligibility Matrix"]}
    />
  );
}
