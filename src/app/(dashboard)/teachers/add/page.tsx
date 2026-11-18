import React from "react";
import { GraduationCap } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function AddTeacherPage() {
  return (
    <PlaceholderPage
      title="Add New Teacher Coordinator"
      description="Register school faculty and coordinators to guide student contingents."
      phaseNumber={4}
      phaseName="Student & Teacher Management"
      icon={GraduationCap}
      subfeatures={["Teacher Contact Form", "Institution Linkage", "Role & Designation Assignment"]}
    />
  );
}
