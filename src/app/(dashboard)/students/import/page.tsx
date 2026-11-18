import React from "react";
import { Users } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function BulkImportStudentsPage() {
  return (
    <PlaceholderPage
      title="Bulk Excel Import"
      description="Upload official Excel templates with pre-validation and row-level error reporting."
      phaseNumber={13}
      phaseName="Bulk Excel Import & Validation Engine"
      icon={Users}
      subfeatures={["XLSX Parser", "Mandatory Field Checks", "Duplicate Validation", "Error Report Download"]}
    />
  );
}
