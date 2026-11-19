"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Search,
  Filter,
  Download,
  Printer,
  RotateCcw,
  Building2,
  Briefcase,
  CheckCircle2,
  XCircle,
  Clock,
  Phone,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { TeacherReportItem } from "@/types/reports";
import { getTeacherAnalyticsReportAction } from "@/lib/reports/actions";
import { toast } from "@/lib/toast";

interface TeacherReportsViewProps {
  initialItems: TeacherReportItem[];
  totals: {
    totalTeachers: number;
  };
}

export function TeacherReportsView({ initialItems, totals }: TeacherReportsViewProps) {
  const [items, setItems] = useState<TeacherReportItem[]>(initialItems);
  const [searchQuery, setSearchQuery] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSearch = (q: string) => {
    startTransition(async () => {
      try {
        const res = await getTeacherAnalyticsReportAction({ search: q });
        setItems(res.items);
      } catch {
        toast.error("Failed to filter faculty members");
      }
    });
  };

  const exportCSV = () => {
    const headers = [
      "Teacher Code",
      "Teacher Name",
      "Institution Name",
      "Branch",
      "Designation",
      "Contact Number",
      "Competition Assignments",
      "Duty Roles",
      "Duty Attendance Status",
    ];
    const rows = items.map((t) => [
      t.teacher_code,
      `"${t.teacher_name.replace(/"/g, '""')}"`,
      `"${t.institution_name.replace(/"/g, '""')}"`,
      `"${t.branch_name || "Main"}"`,
      `"${t.designation}"`,
      `"${t.contact_number}"`,
      t.competition_assignments_count,
      `"${t.duty_roles.join(", ")}"`,
      t.attendance_status,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Faculty_Reports_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success("Faculty report CSV downloaded");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center font-bold">
                <GraduationCap className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Faculty Coordinator & Teacher Analytics</h1>
            </div>
            <p className="text-xs text-slate-500">
              Assigned teacher escorts, venue coordinators, judge liaisons, and active duty attendance verification.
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
            <Button size="sm" onClick={exportCSV} className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold">
              <Download className="h-3.5 w-3.5 mr-1" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Live Metrics Summary Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Faculty Master</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{totals.totalTeachers}</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase">On-Duty Present</span>
            <p className="text-xl font-bold text-emerald-900 mt-0.5">
              {items.filter((t) => t.attendance_status === "PRESENT").length}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200/80">
            <span className="text-[11px] font-semibold text-rose-700 uppercase">Absent from Duty</span>
            <p className="text-xl font-bold text-rose-900 mt-0.5">
              {items.filter((t) => t.attendance_status === "ABSENT").length}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-purple-50 border border-purple-200/80">
            <span className="text-[11px] font-semibold text-purple-700 uppercase">Filtered Faculty</span>
            <p className="text-xl font-bold text-purple-900 mt-0.5">{items.length}</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              type="text"
              placeholder="Search faculty by name, code (e.g. TCH-2026-00001), institution, or duty role..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                handleSearch(e.target.value);
              }}
              className="pl-9 text-xs"
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery("");
              handleSearch("");
            }}
            className="text-xs text-slate-600 border-slate-300 shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" />
            Reset
          </Button>
        </CardContent>
      </Card>

      {/* Main Teacher Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-3">#</th>
                <th className="p-3">Faculty Member</th>
                <th className="p-3">Institution & Designation</th>
                <th className="p-3">Contact</th>
                <th className="p-3">Assigned Duty Roles</th>
                <th className="p-3 text-center">Duty Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No faculty coordinators match your search.
                  </td>
                </tr>
              ) : (
                items.map((tch, idx) => (
                  <tr key={tch.teacher_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{tch.teacher_name}</div>
                      <div className="font-mono text-[10px] text-slate-500">{tch.teacher_code}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-slate-800">{tch.institution_name}</div>
                      <div className="text-[10px] text-slate-500">{tch.designation}</div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1 font-mono text-slate-700">
                        <Phone className="h-3 w-3 text-slate-400" />
                        {tch.contact_number}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {tch.duty_roles.map((r, i) => (
                          <Badge key={i} className="bg-purple-100 text-purple-900 border-purple-200 text-[10px]">
                            {r}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      {tch.attendance_status === "PRESENT" ? (
                        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 gap-1 text-[10px]">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          PRESENT ON-DUTY
                        </Badge>
                      ) : tch.attendance_status === "ABSENT" ? (
                        <Badge className="bg-rose-100 text-rose-800 border-rose-300 gap-1 text-[10px]">
                          <XCircle className="h-3 w-3 text-rose-600" />
                          ABSENT
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-slate-100 text-slate-600 gap-1 text-[10px]">
                          <Clock className="h-3 w-3 text-slate-400" />
                          PENDING CHECK-IN
                        </Badge>
                      )}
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
