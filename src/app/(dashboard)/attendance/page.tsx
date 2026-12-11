import React from "react";
import { AttendanceDashboard } from "@/components/attendance/attendance-dashboard";
import { getAttendanceStatsAction, getAttendanceHistoryAction } from "@/lib/attendance/actions";
import { getCompetitions } from "@/lib/competitions/store";
import { getSchedules } from "@/lib/schedules/store";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Attendance Management | Bharatiya Samskruti Utsav 2026",
  description: "Track on-ground roll call and presence for students, teams, and faculty coordinators.",
};

export default async function AttendancePage() {
  await ensureAppStateHydrated();
  const stats = await getAttendanceStatsAction();
  const history = await getAttendanceHistoryAction({ limit: 6 });
  const schedulesResult = getSchedules({ limit: 100 });
  const compsResult = getCompetitions({ limit: 100 });

  const allCompetitions = compsResult.competitions.map((c) => ({
    id: c.id,
    competition_code: c.competition_code,
    name_english: c.name_english,
    event_day: c.event_day,
  }));

  const allSchedules = (schedulesResult.schedules || []).map((s) => ({
    id: s.id,
    schedule_code: s.schedule_code,
    competition_code: s.competition_code,
    venue_name: s.venue_name,
    event_day: s.event_day,
    start_time: s.start_time,
  }));

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <AttendanceDashboard
        initialStats={stats}
        initialHistory={history}
        allCompetitions={allCompetitions}
        allSchedules={allSchedules}
      />
    </div>
  );
}
