import React from "react";
import { StudentReportsView } from "@/components/reports/student-reports-view";
import { getStudentAnalyticsReportAction } from "@/lib/reports/actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Student Reports & Master Directory | Bharatiya Samskruti Utsav 2026",
  description: "Comprehensive student participation analytics, unique student counts, and competition enrollments.",
};

export default async function StudentReportsPage() {
  const data = await getStudentAnalyticsReportAction();

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <StudentReportsView
        initialItems={data.items}
        totals={{
          totalUniqueStudents: data.totalUniqueStudents,
          totalWithRegistrations: data.totalWithRegistrations,
          totalMultiCompetitionStudents: data.totalMultiCompetitionStudents,
        }}
      />
    </div>
  );
}
