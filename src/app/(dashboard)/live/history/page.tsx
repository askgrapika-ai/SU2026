import React from "react";
import { getCompetitionStatusHistory } from "@/lib/live/store";
import { StatusHistoryView } from "@/components/live/status-history-view";

export const metadata = {
  title: "Competition Status Audit History | Bharatiya Samskruti Utsav 2026",
  description: "Chronological immutable ledger of all stage transitions and administrative actions.",
};

export default async function StatusHistoryPage() {
  const history = getCompetitionStatusHistory({ limit: 200 });

  return (
    <div className="container mx-auto py-6 px-4 max-w-7xl">
      <StatusHistoryView initialHistory={history} />
    </div>
  );
}
