import React from "react";
import { InstitutionDirectory } from "@/components/institutions/institution-directory";

export default function CollegesDirectoryPage() {
  return (
    <InstitutionDirectory
      initialType="COLLEGE"
      lockType
      pageTitle="Colleges Directory"
      pageDescription="Filter and manage all participating junior colleges, degree institutions, and university departments."
    />
  );
}
