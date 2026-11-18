import React from "react";
import { UserCheck } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function StudentAttendancePage() {
  return (
    <PlaceholderPage
      title="Student Attendance"
      description="Mark participant presence per scheduled competition session."
      phaseNumber={11}
      phaseName="Attendance Management"
      icon={UserCheck}
      subfeatures={["Session Roster", "One-Click Check-In", "Absence Reason Logging", "Registration ID Linkage"]}
    />
  );
}
