import React from "react";
import { getSessionExecutions } from "@/lib/live/store";
import { getVenues } from "@/lib/competitions/store";
import { CompetitionControlView } from "@/components/live/competition-control-view";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Competition Status Control | Bharatiya Samskruti Utsav 2026",
  description:
    "Authorized Stage Manager control desk to trigger execution state transitions across festival sessions.",
};

export default async function CompetitionControlPage() {
  await ensureAppStateHydrated();
  const { sessions } = getSessionExecutions();
  const { venues } = getVenues({ limit: 100 });

  return (
    <div className="container mx-auto py-6 px-4 max-w-7xl">
      <CompetitionControlView
        initialSessions={sessions}
        venues={venues.map((v) => ({ id: v.id, venue_name: v.venue_name }))}
      />
    </div>
  );
}
