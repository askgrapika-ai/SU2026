import React from "react";
import { StudentDirectory } from "@/components/students/student-directory";

export default function AllStudentsPage() {
  return (
    <StudentDirectory
      initialCategory="ALL"
      pageTitle="Student Management"
      pageDescription="Central student master catalog with permanent Student IDs, automatic category mapping, and institutional links."
    />
  );
}
