import React from "react";
import { Metadata } from "next";
import { getPublicDisplayData } from "@/lib/display/store";
import { MobileLiveScheduleView } from "@/components/display/mobile-live-schedule-view";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Stage Schedule | భారతీయ సంస్కృతి ఉత్సవ్ 2026",
  description:
    "Mobile live stage schedule, current performance tracker, and venue timings for Bharatiya Samskruti Utsav 2026 by Akondi Simhachalam Public Trust.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default async function MobileLivePage() {
  await ensureAppStateHydrated();
  const initialData = getPublicDisplayData();

  return <MobileLiveScheduleView initialData={initialData} />;
}
