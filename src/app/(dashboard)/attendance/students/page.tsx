import React from "react";
import { StudentAttendanceTable } from "@/components/attendance/student-attendance-table";
import { getStudentAttendanceAction } from "@/lib/attendance/actions";
import { INITIAL_COMPETITIONS_CATALOG, getVenues } from "@/lib/competitions/store";

export const metadata = {
  title: "Student Roll Call & Attendance | Bharatiya Samskruti Utsav 2026",
  description: "Mark attendance for individual participants across all scheduled sessions.",
};

interface StudentAttendancePageProps {
  searchParams: Promise<{
    event_day?: string;
    competition_id?: string;
    schedule_id?: string;
  }>;
}

export default async function StudentAttendancePage({
  searchParams,
}: StudentAttendancePageProps) {
  const sp = await searchParams;
  const eventDayParam = sp.event_day;
  const competitionIdParam = sp.competition_id;
  const scheduleIdParam = sp.schedule_id;

  const res = await getStudentAttendanceAction({
    event_day: eventDayParam && eventDayParam !== "ALL" ? Number(eventDayParam) : "ALL",
    competition_id: competitionIdParam || "ALL",
    schedule_id: scheduleIdParam || "ALL",
    limit: 100,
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
      <StudentAttendanceTable
        initialRecords={res.records}
        initialTotal={res.total}
        initialCounts={{
          present: res.presentCount,
          absent: res.absentCount,
          notMarked: res.notMarkedCount,
        }}
        competitions={competitions}
        venues={venues}
        initialFilters={{
          event_day: eventDayParam,
          competition_id: competitionIdParam,
          schedule_id: scheduleIdParam,
        }}
      />
    </div>
  );
}
