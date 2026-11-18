import React from "react";
import { Trophy } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function Day1CompetitionsPage() {
  return (
    <PlaceholderPage
      title="Day 1 Competitions (17 Dec 2026)"
      description="Bhagavad Gita, Bhagavata Padya Parayanam, Burrakatha, Ramayanam, and Bharatiya Vignana Vaibhavam."
      phaseNumber={6}
      phaseName="Competition Management"
      icon={Trophy}
      subfeatures={["5 Scheduled Competitions", "Venue Mapping", "Eligibility Matrix"]}
    />
  );
}
