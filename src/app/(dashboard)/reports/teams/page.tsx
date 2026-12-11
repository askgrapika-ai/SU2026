import React from "react";
import { TeamReportsView } from "@/components/reports/team-reports-view";
import { getTeamAnalyticsReportAction } from "@/lib/reports/actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Group & Team Reports | Bharatiya Samskruti Utsav 2026",
  description: "Analytics on cultural troupes, choral squads, team leaders, and troupe member presence.",
};

export default async function TeamReportsPage() {
  const data = await getTeamAnalyticsReportAction();

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <TeamReportsView
        initialItems={data.items}
        totals={{
          totalTeams: data.totalTeams,
          totalMembers: data.totalMembers,
          fullyPresentTeams: data.fullyPresentTeams,
          partiallyPresentTeams: data.partiallyPresentTeams,
          absentTeams: data.absentTeams,
        }}
      />
    </div>
  );
}
