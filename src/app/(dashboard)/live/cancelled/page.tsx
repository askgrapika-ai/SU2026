import React from "react";
import { getCancelledSessions } from "@/lib/live/store";
import { CancelledCompetitionsView } from "@/components/live/cancelled-competitions-view";

export const metadata = {
  title: "Cancelled Competitions | Bharatiya Samskruti Utsav 2026",
  description: "Cancelled or withdrawn competitions with mandatory justification logs.",
};

export default async function CancelledCompetitionsPage() {
  const sessions = getCancelledSessions();

  return (
    <div className="container mx-auto py-6 px-4 max-w-7xl">
      <CancelledCompetitionsView initialSessions={sessions} />
    </div>
  );
}
