import React from "react";
import { TeacherReportsView } from "@/components/reports/teacher-reports-view";
import { getTeacherAnalyticsReportAction } from "@/lib/reports/actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Faculty & Teacher Reports | Bharatiya Samskruti Utsav 2026",
  description: "Teacher escorts, duty rosters, stage management assignments, and attendance status.",
};

export default async function TeacherReportsPage() {
  const data = await getTeacherAnalyticsReportAction();

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <TeacherReportsView
        initialItems={data.items}
        totals={{
          totalTeachers: data.totalTeachers,
        }}
      />
    </div>
  );
}
