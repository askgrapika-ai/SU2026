"use client";

import React from "react";
import Link from "next/link";
import {
  Tag,
  Download,
  Printer,
  Users,
  Award,
  Building2,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CategoryWiseReportItem } from "@/types/reports";
import { toast } from "@/lib/toast";

interface CategoryWiseReportsViewProps {
  categories: CategoryWiseReportItem[];
}

export function CategoryWiseReportsView({ categories }: CategoryWiseReportsViewProps) {
  const chartData = categories.map((c) => ({
    name: c.category_code,
    fullName: c.category_name,
    students: c.total_students,
    registrations: c.total_registrations,
    competitions: c.competitions_count,
  }));

  const exportCSV = () => {
    const headers = [
      "Category Code",
      "Category Name",
      "Eligible Classes",
      "Total Enrolled Students",
      "Total Registrations",
      "Individual Regs",
      "Team Regs",
      "Competitions Count",
      "Institutions Count",
      "Present Count",
      "Absent Count",
      "Attendance Rate (%)",
    ];
    const rows = categories.map((c) => [
      c.category_code,
      `"${c.category_name}"`,
      `"${c.eligible_classes}"`,
      c.total_students,
      c.total_registrations,
      c.individual_registrations,
      c.team_registrations,
      c.competitions_count,
      c.institutions_count,
      c.present_count,
      c.absent_count,
      `"${c.attendance_rate}%"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Category_Wise_Analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success("Category-wise analytics CSV downloaded");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                <Tag className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Category-Wise Age Group Analytics</h1>
            </div>
            <p className="text-xs text-slate-500">
              Participation distribution across all 5 official age groups: Sub-Juniors, Juniors-1, Juniors-2, Seniors, and Super Seniors.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/reports">
              <Button variant="outline" size="sm" className="text-xs">
                &larr; Analytics Hub
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="text-xs">
              <Printer className="h-3.5 w-3.5 mr-1" />
              Print
            </Button>
            <Button size="sm" onClick={exportCSV} className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold">
              <Download className="h-3.5 w-3.5 mr-1" />
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      {/* 5 Categories Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {categories.map((c) => (
          <Card key={c.category_code} className="border-slate-200 shadow-sm hover:border-amber-300 transition-colors">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between">
                <Badge className="bg-amber-100 text-amber-900 border-amber-300 font-mono text-[11px]">
                  {c.category_code}
                </Badge>
                <span className="text-[10px] text-slate-500 font-semibold">{c.competitions_count} Contests</span>
              </div>
              <CardTitle className="text-sm font-bold text-slate-900 mt-2">
                {c.category_name}
              </CardTitle>
              <CardDescription className="text-[11px] text-slate-500 line-clamp-1" title={c.eligible_classes}>
                {c.eligible_classes}
              </CardDescription>
            </CardHeader>

            <CardContent className="p-4 pt-2 space-y-2.5">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 rounded bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Students</span>
                  <p className="text-base font-bold text-slate-900 mt-0.5">{c.total_students}</p>
                </div>
                <div className="p-2 rounded bg-emerald-50 border border-emerald-100">
                  <span className="text-[10px] text-emerald-700 uppercase font-semibold">Entries</span>
                  <p className="text-base font-bold text-emerald-950 mt-0.5">{c.total_registrations}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Attendance</span>
                <span className="font-bold text-emerald-700">{c.attendance_rate}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full"
                  style={{ width: `${c.attendance_rate}%` }}
                />
              </div>

              <div className="text-[10px] text-slate-500 pt-1">
                {c.individual_registrations} solo • {c.team_registrations} troupe entries
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Category Chart */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-bold text-slate-900">
            Student Cohort & Registration Comparison Across Categories
          </CardTitle>
          <CardDescription className="text-xs">
            Volume of enrolled students versus competition entries per official festival category.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 15, right: 15, left: -15, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#ffffff", borderRadius: "8px", fontSize: "11px", borderColor: "#e2e8f0" }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="students" name="Enrolled Pupils" fill="#d97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="registrations" name="Competition Entries" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
