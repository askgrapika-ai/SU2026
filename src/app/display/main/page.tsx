import React from "react";
import { Metadata } from "next";
import { getPublicDisplayData } from "@/lib/display/store";
import { UnifiedLiveDisplayView } from "@/components/display/unified-live-display-view";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Information Display | భారతీయ సంస్కృతి ఉత్సవ్ 2026",
  description:
    "Real-time public live display for Bharatiya Samskruti Utsav 2026 competitions, stage occupancy, and schedules by Akondi Simhachalam Services Trust.",
};

export default async function PublicLiveDisplayPage() {
  await ensureAppStateHydrated();
  const initialData = getPublicDisplayData();

  return <UnifiedLiveDisplayView initialData={initialData} />;
}
