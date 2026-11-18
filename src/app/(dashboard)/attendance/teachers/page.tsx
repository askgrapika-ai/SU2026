import React from "react";
import { UserCheck } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function TeacherAttendancePage() {
  return (
    <PlaceholderPage
      title="Teacher Coordinator Attendance"
      description="Record teacher presence at assigned event venues."
      phaseNumber={11}
      phaseName="Attendance Management"
      icon={UserCheck}
      subfeatures={["Venue Check-In", "Escort Roster Check", "Coordinator Verification"]}
    />
  );
}
