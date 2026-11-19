"use client";

import React from "react";
import Link from "next/link";
import {
  Calendar,
  Download,
  Printer,
  Users,
  Building2,
  Award,
  GraduationCap,
  MapPin,
  TrendingUp,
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
import { DayWiseReportItem } from "@/types/reports";
import { toast } from "@/lib/toast";

interface DayWiseReportsViewProps {
  days: DayWiseReportItem[];
}

export function DayWiseReportsView({ days }: DayWiseReportsViewProps) {
  const chartData = days.map((d) => ({
    day: `Day ${d.event_day}`,
    registrations: d.total_registrations,
    students: d.participating_students,
    institutions: d.participating_institutions,
    competitions: d.total_competitions,
  }));

  const exportCSV = () => {
    const headers = [
      "Event Day",
      "Date",
      "Day of Week",
      "Festival Theme",
      "Total Competitions",
      "Total Registrations",
      "Individual Regs",
      "Team Regs",
      "Participating Students",
      "Participating Institutions",
      "Assigned Teachers",
      "Present Count",
      "Absent Count",
      "Attendance Rate (%)",
      "Active Venues",
    ];
    const rows = days.map((d) => [
      `"Day ${d.event_day}"`,
      `"${d.date_label}"`,
      d.day_of_week,
      `"${d.theme.replace(/"/g, '""')}"`,
      d.total_competitions,
      d.total_registrations,
      d.individual_registrations,
      d.team_registrations,
      d.participating_students,
      d.participating_institutions,
      d.assigned_teachers,
      d.present_count,
      d.absent_count,
      `"${d.attendance_rate}%"`,
      `"${d.venues_active.join("; ")}"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Day_Wise_Analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success("Day-wise analytics CSV downloaded");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center font-bold">
                <Calendar className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Day-Wise Festival Analytics (Dec 17 - 19, 2026)</h1>
            </div>
            <p className="text-xs text-slate-500">
              Comparative operations, student load, venue utilization, and participation across all 3 festival days.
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
            <Button size="sm" onClick={exportCSV} className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">
              <Download className="h-3.5 w-3.5 mr-1" />
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      {/* 3 Day Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {days.map((d) => (
          <Card key={d.event_day} className="border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
            <div className={`p-4 text-white ${
              d.event_day === 1 ? "bg-gradient-to-r from-teal-600 to-teal-800" :
              d.event_day === 2 ? "bg-gradient-to-r from-blue-600 to-blue-800" :
              "bg-gradient-to-r from-purple-600 to-purple-800"
            }`}>
              <div className="flex items-center justify-between">
                <Badge className="bg-white/20 text-white border-none font-bold text-xs">
                  Day {d.event_day}
                </Badge>
                <span className="text-xs font-medium text-white/90">{d.day_of_week}</span>
              </div>
              <h3 className="text-lg font-bold mt-2">{d.date_label}</h3>
              <p className="text-xs text-white/80 line-clamp-2 mt-1">{d.theme}</p>
            </div>

            <CardContent className="p-4 space-y-3 bg-white">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Competitions</span>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">{d.total_competitions}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-100">
                  <span className="text-[10px] text-emerald-700 uppercase font-semibold">Registrations</span>
                  <p className="text-lg font-bold text-emerald-950 mt-0.5">{d.total_registrations}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-100">
                  <span className="text-[10px] text-blue-700 uppercase font-semibold">Unique Students</span>
                  <p className="text-lg font-bold text-blue-950 mt-0.5">{d.participating_students}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-100">
                  <span className="text-[10px] text-purple-700 uppercase font-semibold">Institutions</span>
                  <p className="text-lg font-bold text-purple-950 mt-0.5">{d.participating_institutions}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-600">Attendance Turnout</span>
                <span className="font-bold text-emerald-700">{d.attendance_rate}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full"
                  style={{ width: `${d.attendance_rate}%` }}
                />
              </div>

              <div className="pt-2 text-[11px] text-slate-500">
                <span className="font-semibold text-slate-700">Venues Active:</span>{" "}
                {d.venues_active.join(", ") || "Main Auditorium"}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Comparison Chart */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-bold text-slate-900">
            Day-Wise Multi-Metric Comparison
          </CardTitle>
          <CardDescription className="text-xs">
            Comparison of registrations, participating students, institutions, and competitions.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 15, right: 15, left: -15, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#ffffff", borderRadius: "8px", fontSize: "11px", borderColor: "#e2e8f0" }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="registrations" name="Total Registrations" fill="#059669" radius={[4, 4, 0, 0]} />
                <Bar dataKey="students" name="Unique Students" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="institutions" name="Institutions" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="competitions" name="Competitions" fill="#d97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
