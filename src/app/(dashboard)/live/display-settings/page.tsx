import React from "react";
import { Metadata } from "next";
import { getDisplaySettings, getAnnouncements } from "@/lib/display/store";
import { AdminDisplayControlView } from "@/components/display/admin-display-control-view";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Display Control Desk | Live Management",
  description: "Configure screen rotation, active event day, live sections, and instant broadcast announcements.",
};

export default async function LiveDisplaySettingsPage() {
  await ensureAppStateHydrated();
  const settings = getDisplaySettings();
  const announcements = getAnnouncements();

  return (
    <AdminDisplayControlView
      initialSettings={settings}
      initialAnnouncements={announcements}
    />
  );
}
