import React from "react";
import { getUpcomingSessions } from "@/lib/live/store";
import { UpcomingCompetitionsView } from "@/components/live/upcoming-competitions-view";

export const metadata = {
  title: "Upcoming Competitions | Bharatiya Samskruti Utsav 2026",
  description: "Competitions scheduled across the 3 event days awaiting stage execution.",
};

export default async function UpcomingCompetitionsPage() {
  const sessions = getUpcomingSessions();

  return (
    <div className="container mx-auto py-6 px-4 max-w-7xl">
      <UpcomingCompetitionsView initialSessions={sessions} />
    </div>
  );
}
