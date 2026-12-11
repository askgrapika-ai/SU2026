import React from "react";
import { InstitutionReportsView } from "@/components/reports/institution-reports-view";
import { getInstitutionAnalyticsReportAction } from "@/lib/reports/actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Institution Reports & Analytics | Bharatiya Samskruti Utsav 2026",
  description: "Participation metrics, student cohort breakdowns, and attendance for schools and colleges.",
};

export default async function InstitutionReportsPage() {
  const data = await getInstitutionAnalyticsReportAction();

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <InstitutionReportsView
        initialItems={data.items}
        totals={{
          totalInstitutions: data.totalInstitutions,
          totalSchools: data.totalSchools,
          totalColleges: data.totalColleges,
          totalEnrolledStudents: data.totalEnrolledStudents,
          totalRegistrations: data.totalRegistrations,
        }}
      />
    </div>
  );
}
