import React from "react";
import { InstitutionDirectory } from "@/components/institutions/institution-directory";

export default function AllInstitutionsPage() {
  return (
    <InstitutionDirectory
      initialType="ALL"
      pageTitle="All Institutions"
      pageDescription="Central directory of all registered schools, colleges, and multi-branch networks for Bharatiya Samskruti Utsav 2026."
    />
  );
}
