import React from "react";
import { StudentDirectory } from "@/components/students/student-directory";

export default function StudentSearchPage() {
  return (
    <StudentDirectory
      pageTitle="Student Search & Catalog"
      pageDescription="Search student master records by Student ID, student name, institution, parent phone, or festival category."
    />
  );
}
