import React from "react";
import { Users } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function AddStudentPage() {
  return (
    <PlaceholderPage
      title="Add New Student"
      description="Register individual students into the master database."
      phaseNumber={4}
      phaseName="Student & Teacher Management"
      icon={Users}
      subfeatures={["Student Name Validation", "Institution Lookup", "Grade/Category Derivation", "Parent Contact Verification"]}
    />
  );
}
