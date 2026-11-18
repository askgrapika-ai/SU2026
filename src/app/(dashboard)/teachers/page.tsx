import React from "react";
import { GraduationCap } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function TeachersPage() {
  return (
    <PlaceholderPage
      title="Teacher Management"
      description="Maintain coordinator records, school affiliations, and operational event assignments."
      phaseNumber={4}
      phaseName="Student & Teacher Management"
      icon={GraduationCap}
      subfeatures={[
        "Teacher Directory",
        "Institution Affiliations",
        "Assigned Students List",
        "Assigned Venues & Competitions",
        "Teacher Attendance Logging",
      ]}
    />
  );
}
