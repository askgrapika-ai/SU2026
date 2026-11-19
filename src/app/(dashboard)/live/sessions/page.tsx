import React from "react";
import { getMultiSessionAggregations } from "@/lib/live/store";
import { MultiSessionView } from "@/components/live/multi-session-view";

export const metadata = {
  title: "Multi-Session Overview | Bharatiya Samskruti Utsav 2026",
  description: "Session-level execution tracking across multi-slot competitions.",
};

export default async function MultiSessionPage() {
  const aggregations = getMultiSessionAggregations();

  return (
    <div className="container mx-auto py-6 px-4 max-w-7xl">
      <MultiSessionView initialAggregations={aggregations} />
    </div>
  );
}
