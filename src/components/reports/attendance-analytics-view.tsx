"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  UserCheck,
  Download,
  Printer,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  TrendingUp,
  Building2,
  Calendar,
  Award,
  Tag,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/toast";

interface AttendanceAnalyticsViewProps {
  stats: {
    totalStudents: number;
    studentsPresent: number;
    studentsAbsent: number;
    studentsNotMarked: number;
    markedTotal: number;
    attendancePercentage: number;
  };
  competitionAttendance: Array<{ code: string; name: string; day: number; registered: number; present: number; absent: number; notMarked: number; rate: number }>;
  institutionAttendance: Array<{ name: string; registered: number; present: number; absent: number; notMarked: number; rate: number }>;
}

export function AttendanceAnalyticsView({
  stats,
  competitionAttendance,
  institutionAttendance,
}: AttendanceAnalyticsViewProps) {
  const [activeTab, setActiveTab] = useState<"COMPETITION" | "INSTITUTION">("COMPETITION");

  const exportCSV = () => {
    const isComp = activeTab === "COMPETITION";
    const headers = isComp
      ? ["Competition Code", "Competition Name", "Event Day", "Total Registered", "Present", "Absent", "Not Marked", "Turnout Rate (%)"]
      : ["Institution Name", "Total Registered", "Present", "Absent", "Not Marked", "Turnout Rate (%)"];

    const rows = isComp
      ? competitionAttendance.map((c) => [
          c.code,
          `"${c.name.replace(/"/g, '""')}"`,
          `"Day ${c.day}"`,
          c.registered,
          c.present,
          c.absent,
          c.notMarked,
          `"${c.rate}%"`,
        ])
      : institutionAttendance.map((i) => [
          `"${i.name.replace(/"/g, '""')}"`,
          i.registered,
          i.present,
          i.absent,
          i.notMarked,
          `"${i.rate}%"`,
        ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Attendance_Analytics_${activeTab}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success("Attendance analytics CSV downloaded");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <UserCheck className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Attendance Verification Analytics</h1>
            </div>
            <p className="text-xs text-slate-500">
              Verified turnout calculations evaluating marked participants (Present / (Present + Absent)) strictly excluding pending records.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/reports">
              <Button variant="outline" size="sm" className="text-xs">
                &larr; Analytics Hub
              </Button>
            </Link>
            <Link href="/attendance">
              <Button variant="outline" size="sm" className="text-xs">
                Live Attendance Desk
              </Button>
            </Link>
            <Button size="sm" onClick={exportCSV} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">
              <Download className="h-3.5 w-3.5 mr-1" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Live Metrics Summary Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Candidates</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{stats.totalStudents}</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase">Present</span>
            <p className="text-xl font-bold text-emerald-900 mt-0.5">{stats.studentsPresent}</p>
          </div>
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200/80">
            <span className="text-[11px] font-semibold text-rose-700 uppercase">Absent</span>
            <p className="text-xl font-bold text-rose-900 mt-0.5">{stats.studentsAbsent}</p>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200/80">
            <span className="text-[11px] font-semibold text-amber-700 uppercase">Pending Roll Call</span>
            <p className="text-xl font-bold text-amber-900 mt-0.5">{stats.studentsNotMarked}</p>
          </div>
          <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200/80">
            <span className="text-[11px] font-semibold text-indigo-700 uppercase">Marked Turnout Rate</span>
            <p className="text-xl font-bold text-indigo-900 mt-0.5">{stats.attendancePercentage}%</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <Button
          variant={activeTab === "COMPETITION" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("COMPETITION")}
          className={`text-xs ${activeTab === "COMPETITION" ? "bg-emerald-700 hover:bg-emerald-800 text-white" : ""}`}
        >
          <Award className="h-3.5 w-3.5 mr-1" />
          Competition-Wise Turnout
        </Button>
        <Button
          variant={activeTab === "INSTITUTION" ? "default" : "outline"}
          size="sm"
          onClick={() => setActiveTab("INSTITUTION")}
          className={`text-xs ${activeTab === "INSTITUTION" ? "bg-emerald-700 hover:bg-emerald-800 text-white" : ""}`}
        >
          <Building2 className="h-3.5 w-3.5 mr-1" />
          Institution-Wise Turnout
        </Button>
      </div>

      {/* Main Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          {activeTab === "COMPETITION" ? (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="p-3">#</th>
                  <th className="p-3">Competition</th>
                  <th className="p-3">Day</th>
                  <th className="p-3 text-right">Registered</th>
                  <th className="p-3 text-right text-emerald-700">Present</th>
                  <th className="p-3 text-right text-rose-700">Absent</th>
                  <th className="p-3 text-right text-amber-700">Not Marked</th>
                  <th className="p-3 text-center">Turnout Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {competitionAttendance.map((c, idx) => (
                  <tr key={c.code} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="font-mono text-[10px] text-slate-500">{c.code}</div>
                    </td>
                    <td className="p-3 text-slate-700">Day {c.day}</td>
                    <td className="p-3 text-right font-bold text-slate-900">{c.registered}</td>
                    <td className="p-3 text-right font-semibold text-emerald-700">{c.present}</td>
                    <td className="p-3 text-right font-semibold text-rose-700">{c.absent}</td>
                    <td className="p-3 text-right font-medium text-amber-700">{c.notMarked}</td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-14 h-2 bg-slate-100 rounded-full overflow-hidden shrink-0 print:hidden">
                          <div
                            className={`h-full rounded-full ${
                              c.rate >= 75 ? "bg-emerald-600" : c.rate >= 50 ? "bg-amber-500" : "bg-rose-500"
                            }`}
                            style={{ width: `${c.rate}%` }}
                          />
                        </div>
                        <span className="font-bold text-slate-900 text-xs">{c.rate}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="p-3">#</th>
                  <th className="p-3">Institution Name</th>
                  <th className="p-3 text-right">Registered</th>
                  <th className="p-3 text-right text-emerald-700">Present</th>
                  <th className="p-3 text-right text-rose-700">Absent</th>
                  <th className="p-3 text-right text-amber-700">Not Marked</th>
                  <th className="p-3 text-center">Turnout Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {institutionAttendance.map((inst, idx) => (
                  <tr key={inst.name} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                    <td className="p-3 font-semibold text-slate-900">{inst.name}</td>
                    <td className="p-3 text-right font-bold text-slate-900">{inst.registered}</td>
                    <td className="p-3 text-right font-semibold text-emerald-700">{inst.present}</td>
                    <td className="p-3 text-right font-semibold text-rose-700">{inst.absent}</td>
                    <td className="p-3 text-right font-medium text-amber-700">{inst.notMarked}</td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-14 h-2 bg-slate-100 rounded-full overflow-hidden shrink-0 print:hidden">
                          <div
                            className={`h-full rounded-full ${
                              inst.rate >= 75 ? "bg-emerald-600" : inst.rate >= 50 ? "bg-amber-500" : "bg-rose-500"
                            }`}
                            style={{ width: `${inst.rate}%` }}
                          />
                        </div>
                        <span className="font-bold text-slate-900 text-xs">{inst.rate}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
