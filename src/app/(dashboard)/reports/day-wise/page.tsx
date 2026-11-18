import React from "react";
import { BarChart3 } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function DayWiseReportsPage() {
  return (
    <PlaceholderPage
      title="Day-Wise Reports"
      description="Daily event summaries across Day 1, Day 2, and Day 3."
      phaseNumber={12}
      phaseName="Analytics Dashboard & Multi-Format Reporting"
      icon={BarChart3}
      subfeatures={["Day 1 Digest", "Day 2 Digest", "Day 3 Digest", "Daily Registration Metrics"]}
    />
  );
}
