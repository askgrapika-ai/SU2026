import React from "react";
import { GraduationCap } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function TeacherAssignmentsPage() {
  return (
    <PlaceholderPage
      title="Teacher Assignments"
      description="Map teacher coordinators to specific competition venues and student groups."
      phaseNumber={4}
      phaseName="Student & Teacher Management"
      icon={GraduationCap}
      subfeatures={["Venue Allocation", "Student Roster Assignment", "Schedule Notification"]}
    />
  );
}
