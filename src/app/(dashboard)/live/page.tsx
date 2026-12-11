import React from "react";
import {
  getSessionExecutions,
  getLiveDashboardSummary,
  getVenueLiveStatuses,
} from "@/lib/live/store";
import { getDisplaySettings } from "@/lib/display/store";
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
  const venuesByDay = {
    1: getVenueLiveStatuses(1),
    2: getVenueLiveStatuses(2),
    3: getVenueLiveStatuses(3),
  };
  const displaySettings = getDisplaySettings();

  return (
    <div className="container mx-auto py-6 px-4 max-w-7xl">
      <LiveDashboardView
        initialSessions={sessions}
        initialSummary={summary}
        venues={venues.map((v) => ({ id: v.id, venue_name: v.venue_name }))}
        venuesByDay={venuesByDay}
        campusMapsUrl={displaySettings.campus_maps_url}
        venueMapsUrls={displaySettings.venue_maps_urls}
        venueDirections={displaySettings.venue_directions}
      />
    </div>
  );
}
