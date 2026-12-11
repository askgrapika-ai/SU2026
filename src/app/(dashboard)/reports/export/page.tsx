import React from "react";
import { ExportCenterView } from "@/components/reports/export-center-view";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Export Center | Bharatiya Samskruti Utsav 2026",
  description: "Download production-grade Excel (.xlsx) workbooks, CSV files, and print reports across 12 event datasets.",
};

export default function ExportCenterPage() {
  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <ExportCenterView />
    </div>
  );
}
