import React from "react";
import { AnalyticsDashboardView } from "@/components/reports/analytics-dashboard-view";
import {
  getAnalyticsOverviewStatsAction,
  getDayWiseAnalyticsReportAction,
  getCategoryWiseAnalyticsReportAction,
} from "@/lib/reports/actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Reports & Analytics Dashboard | Bharatiya Samskruti Utsav 2026",
  description: "Comprehensive event analytics, participation breakdowns, and statistical reports.",
};

export default async function ReportsPage() {
  const stats = await getAnalyticsOverviewStatsAction();
  const dayWiseReport = await getDayWiseAnalyticsReportAction();
  const categoryReport = await getCategoryWiseAnalyticsReportAction();

  const dayWiseData = dayWiseReport.map((d) => ({
    day: `Day ${d.event_day}`,
    registrations: d.total_registrations,
    students: d.participating_students,
    competitions: d.total_competitions,
  }));

  const categoryData = categoryReport.map((c) => ({
    category: c.category_name,
    students: c.total_students,
    registrations: c.total_registrations,
  }));

  const formatData = [
    { name: "Individual Solo", value: stats.individual_registrations, color: "#059669" },
    { name: "Group Troupe", value: stats.group_registrations, color: "#2563eb" },
  ];

  const institutionData = [
    { name: "Schools", value: stats.total_schools, color: "#0284c7" },
    { name: "Colleges", value: stats.total_colleges, color: "#9333ea" },
  ];

  const attendanceData = [
    { name: "Present", value: stats.students_present, color: "#10b981" },
    { name: "Absent", value: stats.students_absent, color: "#f43f5e" },
    { name: "Not Marked", value: stats.students_not_marked, color: "#94a3b8" },
  ];

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <AnalyticsDashboardView
        stats={stats}
        dayWiseData={dayWiseData}
        categoryData={categoryData}
        formatData={formatData}
        institutionData={institutionData}
        attendanceData={attendanceData}
      />
    </div>
  );
}
