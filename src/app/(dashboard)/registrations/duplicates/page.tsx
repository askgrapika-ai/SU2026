import React from "react";
import { ClipboardList } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function DuplicateRecordsPage() {
  return (
    <PlaceholderPage
      title="Duplicate Registration Audits"
      description="Review flagged duplicate registration attempts and resolve registration collisions."
      phaseNumber={5}
      phaseName="Registration Engine"
      icon={ClipboardList}
      subfeatures={["Duplicate Detection Engine", "Collision Logs", "Verification Records"]}
    />
  );
}
