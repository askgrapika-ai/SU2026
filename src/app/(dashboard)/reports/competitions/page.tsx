import React from "react";
import { CompetitionReportsView } from "@/components/reports/competition-reports-view";
import { getCompetitionAnalyticsReportAction } from "@/lib/reports/actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Competition Reports & Analytics | Bharatiya Samskruti Utsav 2026",
  description: "Participation, unique student counts, institution breakdowns, and schedules for all 14 competitions.",
};

export default async function CompetitionReportsPage() {
  const data = await getCompetitionAnalyticsReportAction();

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <CompetitionReportsView
        initialItems={data.items}
        totals={{
          totalCompetitions: data.totalCompetitions,
          totalParticipants: data.totalParticipants,
        }}
      />
    </div>
  );
}
