import React from "react";
import { getCompletedSessions } from "@/lib/live/store";
import { CompletedCompetitionsView } from "@/components/live/completed-competitions-view";

export const metadata = {
  title: "Completed Competitions | Bharatiya Samskruti Utsav 2026",
  description: "Completed festival stages with verified net execution durations.",
};

export default async function CompletedCompetitionsPage() {
  const sessions = getCompletedSessions();

  return (
    <div className="container mx-auto py-6 px-4 max-w-7xl">
      <CompletedCompetitionsView initialSessions={sessions} />
    </div>
  );
}
