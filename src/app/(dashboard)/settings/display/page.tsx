import React from "react";
import { Metadata } from "next";
import { getDisplaySettings, getAnnouncements } from "@/lib/display/store";
import { getVenues } from "@/lib/competitions/store";
import { AdminDisplayControlView } from "@/components/display/admin-display-control-view";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Display Settings | Settings",
  description: "Configure screen rotation, active event day, live sections, and instant broadcast announcements.",
};

export default async function DisplaySettingsPage() {
  await ensureAppStateHydrated();
  const settings = getDisplaySettings();
  const announcements = getAnnouncements();
  const { venues } = getVenues({ limit: 50 });

  return (
    <AdminDisplayControlView
      initialSettings={settings}
      initialAnnouncements={announcements}
      venues={venues.map((v) => ({
        id: v.id,
        venue_name: v.venue_name,
        venue_type: v.venue_type,
      }))}
    />
  );
}
