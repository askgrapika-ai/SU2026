import React from "react";
import { Metadata } from "next";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";
import { getDisplaySettings, getAnnouncements } from "@/lib/display/store";
import { getSessionExecutions } from "@/lib/live/store";
import { MobileLedRemote } from "@/components/live/mobile-led-remote";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mobile LED Remote | Bharatiya Samskruti Utsav 2026",
  description:
    "Mobile-first remote control for the live stage LED display, active festival day, stage status transitions, and scrolling announcements.",
};

export default async function MobileLedRemotePage() {
  await ensureAppStateHydrated();

  const settings = getDisplaySettings();
  const announcements = getAnnouncements();
  const { sessions } = getSessionExecutions();

  return (
    <MobileLedRemote
      initialSettings={settings}
      initialAnnouncements={announcements}
      initialSessions={sessions}
    />
  );
}
