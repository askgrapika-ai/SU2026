import React from "react";
import {
  getSessionExecutions,
  getLiveDashboardSummary,
} from "@/lib/live/store";
import { getVenues } from "@/lib/competitions/store";
import { LiveDashboardView } from "@/components/live/live-dashboard-view";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Live Competition Dashboard | Bharatiya Samskruti Utsav 2026",
  description:
    "Real-time competition orchestration, 10 execution lifecycle states, and venue status command center.",
};

export default async function LiveDashboardPage() {
  await ensureAppStateHydrated();
  const { sessions } = getSessionExecutions();
  const summary = getLiveDashboardSummary();
  const { venues } = getVenues({ limit: 100 });

  return (
    <div className="container mx-auto py-6 px-4 max-w-7xl">
      <LiveDashboardView
        initialSessions={sessions}
        initialSummary={summary}
        venues={venues.map((v) => ({ id: v.id, venue_name: v.venue_name }))}
      />
    </div>
  );
}
