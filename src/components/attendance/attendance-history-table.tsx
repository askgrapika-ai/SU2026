"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  History,
  Search,
  Filter,
  RotateCcw,
  UserCheck,
  Users,
  GraduationCap,
  Calendar,
  Clock,
  ArrowRight,
  ShieldCheck,
  FileSpreadsheet,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { AttendanceAuditRecord } from "@/types/attendance";
import { getAttendanceHistoryAction } from "@/lib/attendance/actions";
import { toast } from "@/lib/toast";

interface AttendanceHistoryTableProps {
  initialHistory: AttendanceAuditRecord[];
}

export function AttendanceHistoryTable({
  initialHistory,
}: AttendanceHistoryTableProps) {
  const [history, setHistory] = useState<AttendanceAuditRecord[]>(initialHistory);
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isPending, startTransition] = useTransition();

  const fetchFilteredHistory = (type: string, q: string) => {
    startTransition(async () => {
      try {
        const res = await getAttendanceHistoryAction({
          type: type === "ALL" ? "ALL" : (type as any),
          search: q,
          limit: 100,
        });
        setHistory(res);
      } catch {
        toast.error("Failed to load audit history");
      }
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFilteredHistory(selectedType, searchQuery);
  };

  const handleReset = () => {
    setSelectedType("ALL");
    setSearchQuery("");
    fetchFilteredHistory("ALL", "");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                <History className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Attendance Audit & History Ledger</h1>
            </div>
            <p className="text-xs text-slate-500">
              Immutable ledger of all attendance events, status corrections, reasons, and user attributions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/attendance">
              <Button variant="outline" size="sm" className="text-xs">
                &larr; Attendance Home
              </Button>
            </Link>
            <Link href="/attendance/students">
              <Button variant="outline" size="sm" className="text-xs">
                Student Roll Call
              </Button>
            </Link>
            <Link href="/attendance/reports">
              <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white text-xs">
                <FileSpreadsheet className="h-3.5 w-3.5 mr-1" />
                Attendance Reports
              </Button>
            </Link>
          </div>
        </div>

        {/* Security / Audit Alert */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-600">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>
            Every manual modification requires a verified reason and records the staff coordinator identity for integrity during certificate issuance.
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4">
          <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                type="text"
                placeholder="Search audit trail by student/team/faculty name, code, reason, or staff..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedType}
                onChange={(e) => {
                  setSelectedType(e.target.value);
                  fetchFilteredHistory(e.target.value, searchQuery);
                }}
                className="text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Categories</option>
                <option value="STUDENT">Individual Students</option>
                <option value="TEAM_MEMBER">Group / Troupe Members</option>
                <option value="TEACHER">Faculty Duties</option>
              </select>

              <Button type="submit" size="sm" className="bg-slate-900 text-white text-xs shrink-0">
                <Search className="h-3.5 w-3.5 mr-1" />
                Search
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="text-xs text-slate-600 border-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                Reset
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Audit Log Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-3">Timestamp</th>
                <th className="p-3">Category</th>
                <th className="p-3">Participant & Code</th>
                <th className="p-3">Competition & Slot</th>
                <th className="p-3">Status Transition</th>
                <th className="p-3">Audit Reason & Justification</th>
                <th className="p-3">Modified By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <History className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-medium text-slate-600">No attendance modification events recorded yet.</p>
                  </td>
                </tr>
              ) : (
                history.map((item) => {
                  const dt = new Date(item.created_at);
                  const formattedDate = dt.toLocaleDateString([], {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  });
                  const formattedTime = dt.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  });

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Timestamp */}
                      <td className="p-3 whitespace-nowrap">
                        <div className="font-mono text-slate-900 font-medium">{formattedTime}</div>
                        <div className="text-[10px] text-slate-400">{formattedDate}</div>
                      </td>

                      {/* Category */}
                      <td className="p-3 whitespace-nowrap">
                        {item.attendance_type === "STUDENT" ? (
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300 text-[10px] font-medium gap-1">
                            <UserCheck className="h-3 w-3" />
                            STUDENT
                          </Badge>
                        ) : item.attendance_type === "TEAM_MEMBER" ? (
                          <Badge className="bg-blue-50 text-blue-700 border-blue-300 text-[10px] font-medium gap-1">
                            <Users className="h-3 w-3" />
                            TEAM TROUPE
                          </Badge>
                        ) : (
                          <Badge className="bg-purple-50 text-purple-700 border-purple-300 text-[10px] font-medium gap-1">
                            <GraduationCap className="h-3 w-3" />
                            FACULTY
                          </Badge>
                        )}
                      </td>

                      {/* Participant */}
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{item.participant_name}</div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                          {item.participant_code}
                        </div>
                      </td>

                      {/* Competition & Schedule */}
                      <td className="p-3">
                        <div className="font-medium text-slate-800 max-w-[180px] truncate" title={item.competition_name}>
                          {item.competition_name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                          {item.schedule_code}
                        </div>
                      </td>

                      {/* Status Transition */}
                      <td className="p-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold">
                          <span
                            className={`px-1.5 py-0.5 rounded ${
                              item.previous_status === "PRESENT"
                                ? "bg-emerald-100 text-emerald-800"
                                : item.previous_status === "ABSENT"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {item.previous_status}
                          </span>
                          <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
                          <span
                            className={`px-1.5 py-0.5 rounded ${
                              item.new_status === "PRESENT"
                                ? "bg-emerald-100 text-emerald-800"
                                : item.new_status === "ABSENT"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {item.new_status}
                          </span>
                        </div>
                      </td>

                      {/* Reason */}
                      <td className="p-3 max-w-[240px]">
                        <p className="text-slate-700 text-[11px] italic">
                          "{item.reason}"
                        </p>
                      </td>

                      {/* Modified By */}
                      <td className="p-3 whitespace-nowrap">
                        <div className="font-medium text-slate-900">{item.corrected_by_name}</div>
                        <div className="text-[10px] text-slate-400">Verified Organiser</div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
