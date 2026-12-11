import React from "react";
import { RegistrationReportsView } from "@/components/reports/registration-reports-view";
import { getRegistrationAnalyticsReportAction } from "@/lib/reports/actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Registration Reports & Analytics | Bharatiya Samskruti Utsav 2026",
  description: "Comprehensive breakdown of registration records, unique students, teams, and squad performers.",
};

export default async function RegistrationReportsPage() {
  const data = await getRegistrationAnalyticsReportAction();

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <RegistrationReportsView
        initialItems={data.items}
        totals={{
          totalRecords: data.totalRecords,
          totalIndividualRecords: data.totalIndividualRecords,
          totalTeamRecords: data.totalTeamRecords,
          totalPreRegistrations: data.totalPreRegistrations,
          totalSpotRegistrations: data.totalSpotRegistrations,
          uniqueStudentCount: data.uniqueStudentCount,
          totalTeamMembersCount: data.totalTeamMembersCount,
        }}
      />
    </div>
  );
}
