import React from "react";
import { Radio } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function LiveRegistrationStatusPage() {
  return (
    <PlaceholderPage
      title="Registration Status & Cutoffs"
      description="Monitor automatic T-10m registration closures and exercise administrative overrides."
      phaseNumber={8}
      phaseName="Registration Closing Automation"
      icon={Radio}
      subfeatures={["Server-Side Deadline Enforcement", "Status Progression (Open -> Closing -> Closed)", "Admin Override: Extend / Reopen", "Audit Log Recording"]}
    />
  );
}
