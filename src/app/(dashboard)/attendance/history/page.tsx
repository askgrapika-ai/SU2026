import React from "react";
import { AttendanceHistoryTable } from "@/components/attendance/attendance-history-table";
import { getAttendanceHistoryAction } from "@/lib/attendance/actions";

export const metadata = {
  title: "Attendance Audit History | Bharatiya Samskruti Utsav 2026",
  description: "Chronological audit log of attendance recordings, status transitions, and coordinator notes.",
};

export default async function AttendanceHistoryPage() {
  const history = await getAttendanceHistoryAction({ limit: 100 });

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <AttendanceHistoryTable initialHistory={history} />
    </div>
  );
}
