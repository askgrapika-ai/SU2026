import React from "react";
import { CategoryWiseReportsView } from "@/components/reports/category-wise-reports-view";
import { getCategoryWiseAnalyticsReportAction } from "@/lib/reports/actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Category-Wise Analytics | Bharatiya Samskruti Utsav 2026",
  description: "Distribution of students, registrations, and competition attendance across CAT-01 to CAT-05.",
};

export default async function CategoryWiseReportsPage() {
  const categories = await getCategoryWiseAnalyticsReportAction();

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <CategoryWiseReportsView categories={categories} />
    </div>
  );
}
