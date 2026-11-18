import React from "react";
import { Trophy } from "lucide-react";
import { PlaceholderPage } from "@/components/shared/placeholder-page";

export default function CompetitionCategoriesPage() {
  return (
    <PlaceholderPage
      title="Student Categories"
      description="Manage the 5 predefined student age groups: Sub Juniors, Juniors-1, Juniors-2, Seniors, and Super Seniors."
      phaseNumber={6}
      phaseName="Competition Management"
      icon={Trophy}
      subfeatures={["Sub Juniors (LKG–2nd)", "Juniors-1 (3rd–5th)", "Juniors-2 (6th–8th)", "Seniors (9th–Inter)", "Super Seniors (Degree–PG)"]}
    />
  );
}
