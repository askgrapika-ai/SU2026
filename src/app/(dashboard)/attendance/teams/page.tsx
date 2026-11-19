import React from "react";
import { TeamAttendanceTable } from "@/components/attendance/team-attendance-table";
import { getTeamAttendanceAction } from "@/lib/attendance/actions";
import { INITIAL_COMPETITIONS_CATALOG, getVenues } from "@/lib/competitions/store";

export const metadata = {
  title: "Team & Troupe Attendance | Bharatiya Samskruti Utsav 2026",
  description: "Mark attendance for cultural squads, singing groups, and drama troupes.",
};

interface TeamAttendancePageProps {
  searchParams: Promise<{
    event_day?: string;
    competition_id?: string;
  }>;
}

export default async function TeamAttendancePage({
  searchParams,
}: TeamAttendancePageProps) {
  const sp = await searchParams;
  const eventDayParam = sp.event_day;
  const competitionIdParam = sp.competition_id;

  const res = await getTeamAttendanceAction({
    event_day: eventDayParam && eventDayParam !== "ALL" ? Number(eventDayParam) : "ALL",
    competition_id: competitionIdParam || "ALL",
    limit: 100,
  });

  const venuesResult = getVenues({ limit: 50 });
  const venues = (venuesResult.venues || []).map((v) => ({
    id: v.id,
    venue_name: v.venue_name,
  }));

  const competitions = INITIAL_COMPETITIONS_CATALOG.filter(
    (c) => c.participation_format === "GROUP" || c.participation_format === "BOTH"
  ).map((c) => ({
    id: c.id,
    competition_code: c.competition_code,
    name_english: c.name_english,
    event_day: c.event_day,
  }));

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <TeamAttendanceTable
        initialRecords={res.records}
        initialTotal={res.total}
        initialCounts={{
          present: res.presentCount,
          partial: res.partialCount,
          absent: res.absentCount,
          notMarked: res.notMarkedCount,
        }}
        competitions={competitions}
        venues={venues}
        initialFilters={{
          event_day: eventDayParam,
          competition_id: competitionIdParam,
        }}
      />
    </div>
  );
}
