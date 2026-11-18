import React from "react";
import { Trophy } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function CompetitionsPage() {
  return (
    <PlaceholderPage
      title="Competition Management"
      description="Manage the 14 master traditional and cultural competitions across 3 festival days."
      phaseNumber={6}
      phaseName="Competition Management & Eligibility Rules"
      icon={Trophy}
      subfeatures={[
        "Database-Driven Catalog (Zero hardcoding)",
        "Day 1: 5 Competitions",
        "Day 2: 4 Competitions",
        "Day 3: 5 Competitions",
        "5 Student Category Rules (Sub Juniors to Super Seniors)",
        "Zero Competition Participant Capacity Restriction",
      ]}
    />
  );
}
