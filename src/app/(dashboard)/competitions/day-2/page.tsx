import React from "react";
import { Trophy } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function Day2CompetitionsPage() {
  return (
    <PlaceholderPage
      title="Day 2 Competitions (18 Dec 2026)"
      description="Harikatha Paatalu, Rama Katha Sudha, Quiz (Jnana Sangamam), and Janapada Nrutyalu."
      phaseNumber={6}
      phaseName="Competition Management"
      icon={Trophy}
      subfeatures={["4 Scheduled Competitions", "Venue Mapping", "Eligibility Matrix"]}
    />
  );
}
