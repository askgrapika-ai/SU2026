import React from "react";
import { AttendanceReportsView } from "@/components/attendance/attendance-reports-view";
import { getAttendanceReportsAction } from "@/lib/attendance/actions";
import { INITIAL_COMPETITIONS_CATALOG, getVenues } from "@/lib/competitions/store";
import { AttendanceReportDimension } from "@/types/attendance";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Multi-Dimensional Attendance Reports | Bharatiya Samskruti Utsav 2026",
  description: "Cross-sectional attendance reporting across 8 dimensions with CSV export and print preview.",
};

interface AttendanceReportsPageProps {
  searchParams: Promise<{
    dimension?: string;
    event_day?: string;
    competition_id?: string;
    venue_id?: string;
  }>;
}

export default async function AttendanceReportsPage({
  searchParams,
}: AttendanceReportsPageProps) {
  const sp = await searchParams;
  const initialDimension: AttendanceReportDimension =
    (sp.dimension as AttendanceReportDimension) || "COMPETITION";

  const res = await getAttendanceReportsAction(initialDimension, {
    event_day: sp.event_day && sp.event_day !== "ALL" ? Number(sp.event_day) : "ALL",
    competition_id: sp.competition_id || "ALL",
    venue_id: sp.venue_id || "ALL",
  });

  const venuesResult = getVenues({ limit: 50 });
  const venues = (venuesResult.venues || []).map((v) => ({
    id: v.id,
    venue_name: v.venue_name,
  }));

  const competitions = INITIAL_COMPETITIONS_CATALOG.map((c) => ({
    id: c.id,
    competition_code: c.competition_code,
    name_english: c.name_english,
    event_day: c.event_day,
  }));

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <AttendanceReportsView
        initialDimension={initialDimension}
        initialRows={res.rows}
        initialTotals={{
          totalRegistered: res.totalRegistered,
          totalPresent: res.totalPresent,
          totalAbsent: res.totalAbsent,
          totalNotMarked: res.totalNotMarked,
          overallTurnout: res.overallTurnout,
        }}
        competitions={competitions}
        venues={venues}
      />
    </div>
  );
}
