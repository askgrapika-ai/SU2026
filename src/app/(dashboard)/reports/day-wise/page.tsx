import React from "react";
import { DayWiseReportsView } from "@/components/reports/day-wise-reports-view";
import { getDayWiseAnalyticsReportAction } from "@/lib/reports/actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Day-Wise Festival Analytics | Bharatiya Samskruti Utsav 2026",
  description: "Operational summaries, student headcounts, venue activity, and attendance across all 3 festival days.",
};

export default async function DayWiseReportsPage() {
  const days = await getDayWiseAnalyticsReportAction();

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <DayWiseReportsView days={days} />
    </div>
  );
}
