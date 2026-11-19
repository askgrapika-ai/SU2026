"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Filter,
  Download,
  Printer,
  RotateCcw,
  UserCheck,
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { StudentReportItem } from "@/types/reports";
import { getStudentAnalyticsReportAction } from "@/lib/reports/actions";
import { toast } from "@/lib/toast";

interface StudentReportsViewProps {
  initialItems: StudentReportItem[];
  totals: {
    totalUniqueStudents: number;
    totalWithRegistrations: number;
    totalMultiCompetitionStudents: number;
  };
}

export function StudentReportsView({ initialItems, totals }: StudentReportsViewProps) {
  const [items, setItems] = useState<StudentReportItem[]>(initialItems);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [isPending, startTransition] = useTransition();

  const handleFilter = (cat: string, q: string) => {
    startTransition(async () => {
      try {
        const res = await getStudentAnalyticsReportAction({
          category_code: cat as any,
          search: q,
        });
        setItems(res.items);
      } catch {
        toast.error("Failed to filter students");
      }
    });
  };

  const handleReset = () => {
    setSelectedCategory("ALL");
    setSearchQuery("");
    handleFilter("ALL", "");
  };

  const exportCSV = () => {
    const headers = [
      "Student Code",
      "Student Name",
      "Institution",
      "Branch",
      "Class",
      "Category",
      "Parent Phone",
      "Total Competitions",
      "Individual Comps",
      "Group Comps",
      "Competitions List",
      "Attendance Status",
    ];
    const rows = items.map((s) => [
      `"${s.student_code}"`,
      `"${s.student_name.replace(/"/g, '""')}"`,
      `"${s.institution_name.replace(/"/g, '""')}"`,
      `"${s.branch_name || "Main"}"`,
      `"${s.class_name}"`,
      `"${s.category_name}"`,
      `"${s.parent_phone}"`,
      s.total_competitions,
      s.individual_competitions,
      s.group_competitions,
      `"${s.competitions_list.join("; ")}"`,
      s.attendance_status,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Student_Master_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success("Student master report CSV downloaded");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                <Users className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Student Master Analytics & Reports</h1>
            </div>
            <p className="text-xs text-slate-500">
              Central student ledger with verified unique counting (students in multiple contests are counted exactly once).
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

        {/* Live Metrics Summary Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Master Unique Students</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{totals.totalUniqueStudents}</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase">Enrolled with Entries</span>
            <p className="text-xl font-bold text-emerald-900 mt-0.5">{totals.totalWithRegistrations}</p>
          </div>
          <div className="p-3 rounded-lg bg-purple-50 border border-purple-200/80">
            <span className="text-[11px] font-semibold text-purple-700 uppercase">Multi-Contest Students</span>
            <p className="text-xl font-bold text-purple-900 mt-0.5">{totals.totalMultiCompetitionStudents}</p>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-200/80">
            <span className="text-[11px] font-semibold text-blue-700 uppercase">Filtered Students</span>
            <p className="text-xl font-bold text-blue-900 mt-0.5">{items.length}</p>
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
              placeholder="Search students by name, STU code (e.g. STU-2026-00001), institution, or grade..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                handleFilter(selectedCategory, e.target.value);
              }}
              className="pl-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                handleFilter(e.target.value, searchQuery);
              }}
              className="text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">All Categories</option>
              <option value="CAT-01">CAT-01: Sub Juniors (LKG-2nd)</option>
              <option value="CAT-02">CAT-02: Juniors-1 (3rd-5th)</option>
              <option value="CAT-03">CAT-03: Juniors-2 (6th-7th)</option>
              <option value="CAT-04">CAT-04: Seniors (8th-10th)</option>
              <option value="CAT-05">CAT-05: Super Seniors (College)</option>
            </select>

            <Button variant="outline" size="sm" onClick={handleReset} className="text-xs text-slate-600 border-slate-300">
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Student Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-3">#</th>
                <th className="p-3">Student Participant</th>
                <th className="p-3">Institution & Branch</th>
                <th className="p-3">Grade & Category</th>
                <th className="p-3 text-center">Competitions</th>
                <th className="p-3">Enrolled Events</th>
                <th className="p-3 text-center">Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No students match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                items.map((stu, idx) => (
                  <tr key={stu.student_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{stu.student_name}</div>
                      <div className="font-mono text-[10px] text-slate-500">{stu.student_code}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-slate-800 truncate max-w-[200px]" title={stu.institution_name}>
                        {stu.institution_name}
                      </div>
                      {stu.branch_name && (
                        <div className="text-[10px] text-slate-500">{stu.branch_name}</div>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-slate-800">{stu.class_name}</div>
                      <Badge variant="outline" className="text-[9px] bg-slate-50 text-slate-700 mt-0.5">
                        {stu.category_name}
                      </Badge>
                    </td>
                    <td className="p-3 text-center">
                      <Badge className="bg-slate-100 text-slate-800 border-slate-300 font-bold text-xs">
                        {stu.total_competitions}
                      </Badge>
                    </td>
                    <td className="p-3 max-w-[220px]">
                      {stu.competitions_list.length > 0 ? (
                        <div className="space-y-0.5">
                          {stu.competitions_list.map((c, i) => (
                            <div key={i} className="text-[11px] text-slate-700 truncate" title={c}>
                              • {c}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">No active entries</span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      {stu.attendance_status === "PRESENT" ? (
                        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 gap-1 text-[10px]">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          PRESENT
                        </Badge>
                      ) : stu.attendance_status === "ABSENT" ? (
                        <Badge className="bg-rose-100 text-rose-800 border-rose-300 gap-1 text-[10px]">
                          <XCircle className="h-3 w-3 text-rose-600" />
                          ABSENT
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-slate-100 text-slate-600 gap-1 text-[10px]">
                          <Clock className="h-3 w-3 text-slate-400" />
                          NOT MARKED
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
