import React from "react";
import { UserCheck } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function TeamAttendancePage() {
  return (
    <PlaceholderPage
      title="Team & Group Attendance"
      description="Mark team attendance and verify full squad arrival at competition venues."
      phaseNumber={11}
      phaseName="Attendance Management"
      icon={UserCheck}
      subfeatures={["Group Squad Checklist", "Leader Verification", "Team Registration Linking"]}
    />
  );
}
