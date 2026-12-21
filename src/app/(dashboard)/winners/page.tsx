import React from "react";
import { Metadata } from "next";
import { getWinners, getWinnerStats } from "@/lib/winners/store";
import { getCompetitions } from "@/lib/registrations/store";
import { queryInstitutions } from "@/lib/institutions/store";
import WinnersManagementConsole from "@/components/winners/winners-management-console";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";
import { getCurrentUser } from "@/lib/auth/server";
import { hasPermission } from "@/lib/auth/permissions";

export const metadata: Metadata = {
  title: "Winners Management & WhatsApp Dispatch | Bharatiya Samskruti Utsav 2026",
  description: "Official festival winners declaration, prize management, and automated Fast2SMS WhatsApp dispatch.",
};

export const dynamic = "force-dynamic";

export default async function WinnersPage() {
  await ensureAppStateHydrated();
  const { data: winners } = getWinners();
  const stats = getWinnerStats();
  const competitions = getCompetitions();
  const currentUser = await getCurrentUser();
  const canEditWinners = hasPermission(currentUser, "Competitions", "edit");
  const institutions = queryInstitutions({ limit: 500 }).institutions.map((i) => ({
    id: i.id,
    institution_name: i.institution_name,
  }));

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <WinnersManagementConsole
        initialWinners={winners}
        initialStats={stats}
        competitions={competitions}
        institutions={institutions}
        canEditWinners={canEditWinners}
      />
    </div>
  );
}
