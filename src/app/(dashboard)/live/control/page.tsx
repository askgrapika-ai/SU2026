import React from "react";
import { Radio } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function LiveControlPage() {
  return (
    <PlaceholderPage
      title="Live Competition Control"
      description="Stage manager control board to transition competitions across 10 lifecycle states."
      phaseNumber={9}
      phaseName="Live Competition Control"
      icon={Radio}
      subfeatures={["Start Competition", "Pause / Resume Session", "Mark Completed", "Emergency Cancel"]}
    />
  );
}
