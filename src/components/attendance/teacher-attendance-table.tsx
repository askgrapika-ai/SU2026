"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  Sparkles,
  Building2,
  Calendar,
  MapPin,
  Check,
  X,
  Phone,
  FileSpreadsheet,
  Briefcase,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  TeacherAttendanceRecord,
  AttendanceStatus,
  AttendanceFilterParams,
} from "@/types/attendance";
import {
  getTeacherAttendanceAction,
  markTeacherAttendanceAction,
  bulkMarkTeacherAttendanceAction,
} from "@/lib/attendance/actions";
import { toast } from "@/lib/toast";

interface TeacherAttendanceTableProps {
  initialRecords: TeacherAttendanceRecord[];
  initialTotal: number;
  initialCounts: {
    present: number;
    absent: number;
    notMarked: number;
  };
  venues: Array<{ id: string; venue_name: string }>;
  initialFilters?: {
    event_day?: string;
  };
}

export function TeacherAttendanceTable({
  initialRecords,
  initialTotal,
  initialCounts,
  venues,
  initialFilters,
}: TeacherAttendanceTableProps) {
  const [teachers, setTeachers] = useState<TeacherAttendanceRecord[]>(initialRecords);
  const [counts, setCounts] = useState(initialCounts);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>(initialFilters?.event_day || "ALL");
  const [selectedVenue, setSelectedVenue] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  const fetchFilteredTeachers = async (newFilters?: Partial<AttendanceFilterParams>) => {
    startTransition(async () => {
      try {
        const res = await getTeacherAttendanceAction({
          search: searchQuery,
          event_day: selectedDay === "ALL" ? "ALL" : Number(selectedDay),
          venue_id: selectedVenue,
          status: selectedStatus,
          limit: 100,
          ...newFilters,
        });
        setTeachers(res.records);
        setCounts({
          present: res.presentCount,
          absent: res.absentCount,
          notMarked: res.notMarkedCount,
        });
      } catch {
        toast.error("Failed to load filtered teacher attendance");
      }
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFilteredTeachers();
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedDay("ALL");
    setSelectedVenue("ALL");
    setSelectedStatus("ALL");
    fetchFilteredTeachers({
      search: "",
      event_day: "ALL",
      venue_id: "ALL",
      status: "ALL",
    });
  };

  // Quick 1-click mark teacher
  const handleMarkTeacher = async (
    record: TeacherAttendanceRecord,
    targetStatus: AttendanceStatus
  ) => {
    if (record.status === targetStatus) return;

    startTransition(async () => {
      try {
        const res = await markTeacherAttendanceAction(
          record.id,
          targetStatus,
          targetStatus === "PRESENT" ? "Faculty duty check-in verified" : "Faculty marked absent from duty"
        );
        if (res.success && res.record) {
          toast.success(`${record.teacher_name} marked as ${targetStatus}`);
          setTeachers((prev) =>
            prev.map((t) => (t.id === record.id ? res.record! : t))
          );
          updateCountsOnStatusChange(record.status, targetStatus);
        } else {
          toast.error(res.error || "Failed to mark teacher attendance");
        }
      } catch {
        toast.error("Error updating teacher attendance");
      }
    });
  };

  const updateCountsOnStatusChange = (oldStatus: AttendanceStatus, newStatus: AttendanceStatus) => {
    setCounts((prev) => {
      const next = { ...prev };
      if (oldStatus === "PRESENT") next.present = Math.max(0, next.present - 1);
      if (oldStatus === "ABSENT") next.absent = Math.max(0, next.absent - 1);
      if (oldStatus === "NOT_MARKED") next.notMarked = Math.max(0, next.notMarked - 1);

      if (newStatus === "PRESENT") next.present += 1;
      if (newStatus === "ABSENT") next.absent += 1;
      if (newStatus === "NOT_MARKED") next.notMarked += 1;
      return next;
    });
  };

  // Bulk Selection
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(teachers.map((t) => t.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleToggleRow = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const handleBulkApply = async (status: AttendanceStatus) => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);

    startTransition(async () => {
      try {
        const res = await bulkMarkTeacherAttendanceAction(ids, status);
        if (res.success) {
          toast.success(`Marked ${res.count} faculty members as ${status}`);
          setSelectedIds(new Set());
          await fetchFilteredTeachers();
        } else {
          toast.error(res.error || "Failed to bulk mark teachers");
        }
      } catch {
        toast.error("Bulk action failed");
      }
    });
  };

  const turnout =
    teachers.length > 0 ? Math.round((counts.present / teachers.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                <GraduationCap className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Faculty Duty Attendance</h1>
            </div>
            <p className="text-xs text-slate-500">
              Track arrival and verify active on-duty presence of teacher coordinators, stage managers, and event in-charges.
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
                Student Desk
              </Button>
            </Link>
            <Link href="/attendance/reports">
              <Button size="sm" className="bg-purple-600 hover:bg-purple-700 text-white text-xs">
                <FileSpreadsheet className="h-3.5 w-3.5 mr-1" />
                Faculty Reports
              </Button>
            </Link>
          </div>
        </div>

        {/* Live Metrics Summary Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Assigned Faculty</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{teachers.length}</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase">Present On-Duty</span>
            <p className="text-xl font-bold text-emerald-900 mt-0.5">{counts.present}</p>
          </div>
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200/80">
            <span className="text-[11px] font-semibold text-rose-700 uppercase">Absent</span>
            <p className="text-xl font-bold text-rose-900 mt-0.5">{counts.absent}</p>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200/80">
            <span className="text-[11px] font-semibold text-amber-700 uppercase">Pending</span>
            <p className="text-xl font-bold text-amber-900 mt-0.5">{counts.notMarked}</p>
          </div>
          <div className="p-3 rounded-lg bg-purple-50 border border-purple-200/80">
            <span className="text-[11px] font-semibold text-purple-700 uppercase">Duty Turnout</span>
            <p className="text-xl font-bold text-purple-900 mt-0.5">{turnout}%</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                type="text"
                placeholder="Search by teacher name, TCH code (e.g. TCH-2026-00001), duty role, or institution..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs"
              />
            </div>
            <Button type="submit" size="sm" className="bg-slate-900 text-white text-xs shrink-0">
              <Search className="h-3.5 w-3.5 mr-1" />
              Search
            </Button>
          </form>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Event Day</label>
              <select
                value={selectedDay}
                onChange={(e) => {
                  setSelectedDay(e.target.value);
                  fetchFilteredTeachers({ event_day: e.target.value === "ALL" ? "ALL" : Number(e.target.value) });
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="ALL">All Days (1 - 3)</option>
                <option value="1">Day 1</option>
                <option value="2">Day 2</option>
                <option value="3">Day 3</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Assigned Venue</label>
              <select
                value={selectedVenue}
                onChange={(e) => {
                  setSelectedVenue(e.target.value);
                  fetchFilteredTeachers({ venue_id: e.target.value });
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="ALL">All Venues</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.venue_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Duty Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  fetchFilteredTeachers({ status: e.target.value });
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="PRESENT">Present On-Duty</option>
                <option value="ABSENT">Absent</option>
                <option value="NOT_MARKED">Not Checked-In</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="w-full text-xs text-slate-600 hover:text-slate-900 border-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                Reset Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Action Header */}
      {selectedIds.size > 0 && (
        <div className="sticky top-4 z-20 rounded-xl bg-purple-950 text-white p-3 shadow-xl flex items-center justify-between gap-4 border border-purple-800 animate-in fade-in">
          <div className="flex items-center gap-3">
            <span className="flex h-6 w-6 rounded-full bg-purple-400 text-purple-950 text-xs font-bold items-center justify-center">
              {selectedIds.size}
            </span>
            <span className="text-xs font-medium">Faculty Members Selected</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => handleBulkApply("PRESENT")}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
            >
              <Check className="h-3.5 w-3.5 mr-1" />
              Mark Present
            </Button>
            <Button
              size="sm"
              onClick={() => handleBulkApply("ABSENT")}
              className="bg-rose-600 hover:bg-rose-700 text-white text-xs h-8"
            >
              <X className="h-3.5 w-3.5 mr-1" />
              Mark Absent
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkApply("NOT_MARKED")}
              className="bg-purple-900 text-purple-200 border-purple-700 hover:bg-purple-800 text-xs h-8"
            >
              Reset to Pending
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedIds(new Set())}
              className="text-purple-300 hover:text-white text-xs h-8"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Main Teacher Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={teachers.length > 0 && selectedIds.size === teachers.length}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                  />
                </th>
                <th className="p-3">Faculty Member</th>
                <th className="p-3">Institution & Designation</th>
                <th className="p-3">Assigned Duty Role</th>
                <th className="p-3">Venue & Session</th>
                <th className="p-3 text-center">Duty Status</th>
                <th className="p-3 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teachers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <GraduationCap className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-medium text-slate-600">No faculty attendance records match your filter criteria.</p>
                  </td>
                </tr>
              ) : (
                teachers.map((tch) => {
                  const isSelected = selectedIds.has(tch.id);
                  return (
                    <tr
                      key={tch.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isSelected ? "bg-purple-50/40" : ""
                      }`}
                    >
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleRow(tch.id)}
                          className="rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                        />
                      </td>

                      {/* Faculty Info */}
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{tch.teacher_name}</div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px]">
                          <Badge variant="outline" className="font-mono text-[10px] bg-slate-50 text-slate-700">
                            {tch.teacher_code}
                          </Badge>
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-600 flex items-center gap-1">
                            <Phone className="h-3 w-3 text-slate-400" />
                            {tch.contact_number}
                          </span>
                        </div>
                      </td>

                      {/* Institution */}
                      <td className="p-3">
                        <div className="font-medium text-slate-800 max-w-[200px] truncate" title={tch.institution_name}>
                          {tch.institution_name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                          {tch.designation}
                        </div>
                      </td>

                      {/* Duty Role */}
                      <td className="p-3">
                        <Badge className="bg-purple-100 text-purple-900 border-purple-300 text-xs font-semibold gap-1">
                          <Briefcase className="h-3 w-3 text-purple-700" />
                          {tch.duty_role}
                        </Badge>
                        <div className="text-[11px] text-slate-500 truncate max-w-[180px] mt-1">
                          {tch.competition_name_english}
                        </div>
                      </td>

                      {/* Venue & Session */}
                      <td className="p-3">
                        <div className="font-medium text-slate-800 flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[150px]">{tch.venue_name}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Day {tch.event_day} • {tch.session} ({tch.start_time})
                        </div>
                      </td>

                      {/* Duty Status */}
                      <td className="p-3 text-center">
                        {tch.status === "PRESENT" ? (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 gap-1 text-[11px]">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            PRESENT ON-DUTY
                          </Badge>
                        ) : tch.status === "ABSENT" ? (
                          <Badge className="bg-rose-100 text-rose-800 border-rose-300 gap-1 text-[11px]">
                            <XCircle className="h-3 w-3 text-rose-600" />
                            ABSENT
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-300 gap-1 text-[11px]">
                            <Clock className="h-3 w-3 text-slate-400" />
                            PENDING CHECK-IN
                          </Badge>
                        )}
                        {tch.check_in_time && (
                          <div className="text-[10px] text-slate-400 mt-1 font-mono">
                            In: {new Date(tch.check_in_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </div>
                        )}
                      </td>

                      {/* Quick Action */}
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant={tch.status === "PRESENT" ? "default" : "outline"}
                            onClick={() => handleMarkTeacher(tch, "PRESENT")}
                            className={`h-7 px-2.5 text-xs font-semibold ${
                              tch.status === "PRESENT"
                                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                                : "text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                            }`}
                          >
                            <Check className="h-3 w-3 mr-1" />
                            Present
                          </Button>

                          <Button
                            size="sm"
                            variant={tch.status === "ABSENT" ? "default" : "outline"}
                            onClick={() => handleMarkTeacher(tch, "ABSENT")}
                            className={`h-7 px-2.5 text-xs font-semibold ${
                              tch.status === "ABSENT"
                                ? "bg-rose-600 hover:bg-rose-700 text-white"
                                : "text-rose-700 border-rose-300 hover:bg-rose-50"
                            }`}
                          >
                            <X className="h-3 w-3 mr-1" />
                            Absent
                          </Button>
                        </div>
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
