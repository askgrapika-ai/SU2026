import React from "react";
import { Users } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function StudentsPage() {
  return (
    <PlaceholderPage
      title="Student Management"
      description="Central master student database. Each student holds a unique atomic ID (STU-2026-XXXXX)."
      phaseNumber={4}
      phaseName="Student & Teacher Management"
      icon={Users}
      subfeatures={[
        "STU-2026-XXXXX ID Generation",
        "Auto-Category Derivation (LKG to PG)",
        "Multi-Competition History View",
        "Parent Phone Directory",
        "Excel Batch Import Engine",
        "Advanced Multi-Filter Search",
      ]}
    />
  );
}
