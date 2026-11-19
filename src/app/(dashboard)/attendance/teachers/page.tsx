import React from "react";
import { TeacherAttendanceTable } from "@/components/attendance/teacher-attendance-table";
import { getTeacherAttendanceAction } from "@/lib/attendance/actions";
import { getVenues } from "@/lib/competitions/store";

export const metadata = {
  title: "Faculty Duty Attendance | Bharatiya Samskruti Utsav 2026",
  description: "Track attendance and duty status for teacher coordinators and stage managers.",
};

interface TeacherAttendancePageProps {
  searchParams: Promise<{
    event_day?: string;
  }>;
}

export default async function TeacherAttendancePage({
  searchParams,
}: TeacherAttendancePageProps) {
  const sp = await searchParams;
  const eventDayParam = sp.event_day;

  const res = await getTeacherAttendanceAction({
    event_day: eventDayParam && eventDayParam !== "ALL" ? Number(eventDayParam) : "ALL",
    limit: 100,
  });

  const venuesResult = getVenues({ limit: 50 });
  const venues = (venuesResult.venues || []).map((v) => ({
    id: v.id,
    venue_name: v.venue_name,
  }));

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <TeacherAttendanceTable
        initialRecords={res.records}
        initialTotal={res.total}
        initialCounts={{
          present: res.presentCount,
          absent: res.absentCount,
          notMarked: res.notMarkedCount,
        }}
        venues={venues}
        initialFilters={{
          event_day: eventDayParam,
        }}
      />
    </div>
  );
}
