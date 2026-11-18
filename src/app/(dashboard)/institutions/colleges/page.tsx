import React from "react";
import { GraduationCap } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function CollegesPage() {
  return (
    <PlaceholderPage
      title="Colleges Directory"
      description="List and filter all participating junior and degree colleges."
      phaseNumber={3}
      phaseName="Institution Management"
      icon={GraduationCap}
      subfeatures={["Junior Colleges", "Degree & PG Colleges", "Branch Details", "Faculty Coordinators"]}
    />
  );
}
