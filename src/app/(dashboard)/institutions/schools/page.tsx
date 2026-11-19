import React from "react";
import { InstitutionDirectory } from "@/components/institutions/institution-directory";

export default function SchoolsDirectoryPage() {
  return (
    <InstitutionDirectory
      initialType="SCHOOL"
      lockType
      pageTitle="Schools Directory"
      pageDescription="Filter and manage all participating primary, upper primary, and secondary high schools."
    />
  );
}
