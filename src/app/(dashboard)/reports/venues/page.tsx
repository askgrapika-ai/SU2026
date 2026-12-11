import React from "react";
import { VenueScheduleReportsView } from "@/components/reports/venue-schedule-reports-view";
import { getVenueScheduleAnalyticsReportAction } from "@/lib/reports/actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Venue & Schedule Analytics | Bharatiya Samskruti Utsav 2026",
  description: "Session load, day-wise stage utilization, and participant presence across festival venues.",
};

export default async function VenueReportsPage() {
  const data = await getVenueScheduleAnalyticsReportAction();

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <VenueScheduleReportsView items={data.items} totals={{ totalActiveVenues: data.totalActiveVenues, totalScheduledSlots: data.totalScheduledSlots }} />
    </div>
  );
}
