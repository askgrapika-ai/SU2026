import React from "react";
import { UserCheck } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function AttendancePage() {
  return (
    <PlaceholderPage
      title="Attendance Management"
      description="Track on-ground attendance for registered students, teams, and teacher coordinators."
      phaseNumber={11}
      phaseName="Attendance Management"
      icon={UserCheck}
      subfeatures={[
        "Individual Student Roll Call",
        "Group Squad Check-In",
        "Teacher Coordinator Presence",
        "Present / Absent / Not Marked Statuses",
        "Filter by Competition & Venue",
        "Zero Exposure on Public Display",
      ]}
    />
  );
}
