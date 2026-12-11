import React from "react";
import { AttendanceAnalyticsView } from "@/components/reports/attendance-analytics-view";
import { getAnalyticsOverviewStatsAction, getCompetitionAnalyticsReportAction, getInstitutionAnalyticsReportAction } from "@/lib/reports/actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Attendance Analytics | Bharatiya Samskruti Utsav 2026",
  description: "Cross-sectional attendance verification, marked turn-out percentages, and absentees reporting.",
};

export default async function AttendanceAnalyticsPage() {
  const stats = await getAnalyticsOverviewStatsAction();
  const comps = await getCompetitionAnalyticsReportAction();
  const insts = await getInstitutionAnalyticsReportAction();

  const competitionAttendance = comps.items.map((c) => ({
    code: c.competition_code,
    name: c.name_english,
    day: c.event_day,
    registered: c.total_participants,
    present: c.present_count,
    absent: c.absent_count,
    notMarked: c.total_participants - (c.present_count + c.absent_count),
    rate: c.attendance_rate,
  }));

  const institutionAttendance = insts.items.map((i) => ({
    name: i.institution_name,
    registered: i.total_registrations,
    present: i.present_count,
    absent: i.absent_count,
    notMarked: i.not_marked_count,
    rate: i.attendance_rate,
  }));

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <AttendanceAnalyticsView
        stats={{
          totalStudents: stats.total_students,
          studentsPresent: stats.students_present,
          studentsAbsent: stats.students_absent,
          studentsNotMarked: stats.students_not_marked,
          markedTotal: stats.total_marked_attendance,
          attendancePercentage: stats.attendance_percentage,
        }}
        competitionAttendance={competitionAttendance}
        institutionAttendance={institutionAttendance}
      />
    </div>
  );
}
