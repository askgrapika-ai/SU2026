"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  Building2,
  Search,
  Filter,
  Download,
  Printer,
  RotateCcw,
  Users,
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { InstitutionReportItem, ReportFilterParams } from "@/types/reports";
import { getInstitutionAnalyticsReportAction } from "@/lib/reports/actions";
import { toast } from "@/lib/toast";

interface InstitutionReportsViewProps {
  initialItems: InstitutionReportItem[];
  totals: {
    totalInstitutions: number;
    totalSchools: number;
    totalColleges: number;
    totalEnrolledStudents: number;
    totalRegistrations: number;
  };
}

export function InstitutionReportsView({ initialItems, totals }: InstitutionReportsViewProps) {
  const [items, setItems] = useState<InstitutionReportItem[]>(initialItems);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [isPending, startTransition] = useTransition();

  const handleFilter = (type: string, q: string) => {
    startTransition(async () => {
      try {
        const res = await getInstitutionAnalyticsReportAction({
          institution_type: type as any,
          search: q,
        });
        setItems(res.items);
      } catch {
        toast.error("Failed to filter institutions");
      }
    });
  };

  const handleReset = () => {
    setSelectedType("ALL");
    setSearchQuery("");
    handleFilter("ALL", "");
  };

  const exportCSV = () => {
    const headers = [
      "Institution Code",
      "Institution Name",
      "Type",
      "City",
      "District",
      "Branches",
      "Enrolled Students",
      "Total Registrations",
      "Individual Regs",
      "Group Regs",
      "Competitions Entered",
      "Attendance Rate (%)",
    ];
    const rows = items.map((i) => [
      `"${i.institution_code}"`,
      `"${i.institution_name.replace(/"/g, '""')}"`,
      i.institution_type,
      `"${i.city}"`,
      `"${i.district}"`,
      i.branch_count,
      i.enrolled_students,
      i.total_registrations,
      i.individual_registrations,
      i.group_registrations,
      i.competitions_count,
      `"${i.attendance_rate}%"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Institution_Reports_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success("Institution report CSV downloaded");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <Building2 className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Institution Participation Analytics</h1>
            </div>
            <p className="text-xs text-slate-500">
              Analysis of registered schools, junior colleges, degree faculties, student cohorts, and overall turn-out.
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
            <Button size="sm" onClick={exportCSV} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">
              <Download className="h-3.5 w-3.5 mr-1" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Live Metrics Summary Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Institutions</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{totals.totalInstitutions}</p>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-200/80">
            <span className="text-[11px] font-semibold text-blue-700 uppercase">Schools</span>
            <p className="text-xl font-bold text-blue-900 mt-0.5">{totals.totalSchools}</p>
          </div>
          <div className="p-3 rounded-lg bg-purple-50 border border-purple-200/80">
            <span className="text-[11px] font-semibold text-purple-700 uppercase">Colleges</span>
            <p className="text-xl font-bold text-purple-900 mt-0.5">{totals.totalColleges}</p>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200/80">
            <span className="text-[11px] font-semibold text-amber-700 uppercase">Enrolled Students</span>
            <p className="text-xl font-bold text-amber-900 mt-0.5">{totals.totalEnrolledStudents}</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase">Registrations</span>
            <p className="text-xl font-bold text-emerald-900 mt-0.5">{totals.totalRegistrations}</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              type="text"
              placeholder="Search institutions by name, code (e.g. INS-2026-00001), city, or district..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                handleFilter(selectedType, e.target.value);
              }}
              className="pl-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                handleFilter(e.target.value, searchQuery);
              }}
              className="text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="ALL">All Types (Schools & Colleges)</option>
              <option value="SCHOOL">Schools Only</option>
              <option value="COLLEGE">Colleges Only</option>
            </select>

            <Button variant="outline" size="sm" onClick={handleReset} className="text-xs text-slate-600 border-slate-300">
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Institution Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-3">#</th>
                <th className="p-3">Institution</th>
                <th className="p-3">Type</th>
                <th className="p-3">Location</th>
                <th className="p-3 text-right">Branches</th>
                <th className="p-3 text-right">Students</th>
                <th className="p-3 text-right">Registrations</th>
                <th className="p-3 text-right">Competitions</th>
                <th className="p-3 text-center">Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No institutions match the filter criteria.
                  </td>
                </tr>
              ) : (
                items.map((inst, idx) => (
                  <tr key={inst.institution_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{inst.institution_name}</div>
                      <div className="font-mono text-[10px] text-slate-500">{inst.institution_code}</div>
                    </td>
                    <td className="p-3">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-semibold ${
                          inst.institution_type === "SCHOOL"
                            ? "bg-blue-50 text-blue-700 border-blue-300"
                            : "bg-purple-50 text-purple-700 border-purple-300"
                        }`}
                      >
                        {inst.institution_type}
                      </Badge>
                    </td>
                    <td className="p-3 text-slate-700">
                      {inst.city}, {inst.district}
                    </td>
                    <td className="p-3 text-right font-medium text-slate-800">{inst.branch_count}</td>
                    <td className="p-3 text-right font-semibold text-slate-900">{inst.enrolled_students}</td>
                    <td className="p-3 text-right font-semibold text-emerald-800">
                      {inst.total_registrations}
                      <span className="text-[10px] font-normal text-slate-500 block">
                        ({inst.individual_registrations} ind, {inst.group_registrations} grp)
                      </span>
                    </td>
                    <td className="p-3 text-right font-medium text-slate-800">{inst.competitions_count}</td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden shrink-0 print:hidden">
                          <div
                            className={`h-full rounded-full ${
                              inst.attendance_rate >= 75 ? "bg-emerald-600" : inst.attendance_rate >= 50 ? "bg-amber-500" : "bg-rose-500"
                            }`}
                            style={{ width: `${inst.attendance_rate}%` }}
                          />
                        </div>
                        <span className="font-bold text-slate-900 text-xs">{inst.attendance_rate}%</span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
