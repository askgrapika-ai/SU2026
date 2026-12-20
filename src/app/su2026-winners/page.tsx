import React from "react";
import { Metadata } from "next";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";
import { getWinners } from "@/lib/winners/store";
import {
  PublicWinnersShowcase,
  PublicWinnerItem,
} from "@/components/winners/public-winners-showcase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SU2026 Final Winners | Akondi Simhachalam Services Trust",
  description:
    "Official competition winners list for Bharatiya Samskruti Utsav 2026 by Akondi Simhachalam Services Trust, Amalapuram.",
};

export default async function PublicSu2026WinnersPage() {
  await ensureAppStateHydrated();
  const { data } = getWinners();

  const publicWinners: PublicWinnerItem[] = data.map((w) => ({
    id: w.id,
    competition_code: w.competition_code,
    competition_name_english: w.competition_name_english,
    competition_name_telugu: w.competition_name_telugu,
    event_day: w.event_day,
    category_name: w.category_name,
    class_name: w.class_name || null,
    prize_rank: w.prize_rank,
    prize_title_english: w.prize_title_english,
    prize_title_telugu: w.prize_title_telugu,
    student_name: w.student_name,
    institution_name: w.institution_name,
    remarks: w.remarks || null,
  }));

  return <PublicWinnersShowcase winners={publicWinners} />;
}
