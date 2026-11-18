import React from "react";
import { ClipboardList } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function SpotRegistrationsPage() {
  return (
    <PlaceholderPage
      title="Spot Registration Desk"
      description="Optimized high-speed interface for on-ground festival registrations."
      phaseNumber={5}
      phaseName="Registration Engine"
      icon={ClipboardList}
      subfeatures={["Quick Student Search / Add", "Real-time T-10m Cutoff Check", "Instant Token Generation"]}
    />
  );
}
