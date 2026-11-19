"use client";

import React, { useState, useTransition, useMemo } from "react";
import Link from "next/link";
import {
  UserCheck,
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
  Edit2,
  AlertCircle,
  FileSpreadsheet,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  StudentAttendanceRecord,
  AttendanceStatus,
  AttendanceFilterParams,
} from "@/types/attendance";
import {
  markStudentAttendanceAction,
  bulkMarkStudentAttendanceAction,
  getStudentAttendanceAction,
} from "@/lib/attendance/actions";
import { toast } from "@/lib/toast";

interface StudentAttendanceTableProps {
  initialRecords: StudentAttendanceRecord[];
  initialTotal: number;
  initialCounts: {
    present: number;
    absent: number;
    notMarked: number;
  };
  competitions: Array<{ id: string; competition_code: string; name_english: string; event_day: number }>;
  venues: Array<{ id: string; venue_name: string }>;
  initialFilters?: {
    event_day?: string;
    competition_id?: string;
    schedule_id?: string;
  };
}

export function StudentAttendanceTable({
  initialRecords,
  initialTotal,
  initialCounts,
  competitions,
  venues,
  initialFilters,
}: StudentAttendanceTableProps) {
  const [records, setRecords] = useState<StudentAttendanceRecord[]>(initialRecords);
  const [counts, setCounts] = useState(initialCounts);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>(initialFilters?.event_day || "ALL");
  const [selectedComp, setSelectedComp] = useState<string>(initialFilters?.competition_id || "ALL");
  const [selectedVenue, setSelectedVenue] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  // Reason Dialog for correction
  const [correctionTarget, setCorrectionTarget] = useState<{
    record: StudentAttendanceRecord;
    newStatus: AttendanceStatus;
  } | null>(null);
  const [correctionReason, setCorrectionReason] = useState("");
  const [customReason, setCustomReason] = useState("");

  // Bulk action confirmation dialog
  const [bulkTarget, setBulkTarget] = useState<AttendanceStatus | null>(null);

  const fetchFilteredRecords = async (newFilters?: Partial<AttendanceFilterParams>) => {
    startTransition(async () => {
      try {
        const res = await getStudentAttendanceAction({
          search: searchQuery,
          event_day: selectedDay === "ALL" ? "ALL" : Number(selectedDay),
          competition_id: selectedComp,
          venue_id: selectedVenue,
          status: selectedStatus,
          limit: 100,
          ...newFilters,
        });
        setRecords(res.records);
        setCounts({
          present: res.presentCount,
          absent: res.absentCount,
          notMarked: res.notMarkedCount,
        });
      } catch {
        toast.error("Failed to load filtered student attendance");
      }
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFilteredRecords();
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedDay("ALL");
    setSelectedComp("ALL");
    setSelectedVenue("ALL");
    setSelectedStatus("ALL");
    fetchFilteredRecords({
      search: "",
      event_day: "ALL",
      competition_id: "ALL",
      venue_id: "ALL",
      status: "ALL",
    });
  };

  // Quick 1-click attendance marking or trigger dialog if changing existing mark
  const handleQuickMark = async (
    record: StudentAttendanceRecord,
    targetStatus: AttendanceStatus
  ) => {
    if (record.status === targetStatus) return;

    // If changing already marked status (e.g. from Present to Absent or vice versa), ask for reason
    if (record.status !== "NOT_MARKED" && targetStatus !== "NOT_MARKED") {
      setCorrectionTarget({ record, newStatus: targetStatus });
      setCorrectionReason("Status corrected during roll call verification");
      return;
    }

    // Direct mark
    startTransition(async () => {
      try {
        const res = await markStudentAttendanceAction(
          record.id,
          targetStatus,
          targetStatus === "PRESENT" ? "Roll-call check-in" : "Marked absent during reporting window"
        );
        if (res.success && res.record) {
          toast.success(`${record.student_name} marked as ${targetStatus}`);
          // update local state
          setRecords((prev) =>
            prev.map((r) => (r.id === record.id ? res.record! : r))
          );
          // update counts
          updateCountsOnStatusChange(record.status, targetStatus);
        } else {
          toast.error(res.error || "Failed to mark attendance");
        }
      } catch {
        toast.error("An error occurred while updating attendance");
      }
    });
  };

  const handleConfirmCorrection = async () => {
    if (!correctionTarget) return;
    const finalReason = customReason.trim() ? customReason : correctionReason;
    if (!finalReason.trim()) {
      toast.error("Please provide a reason for correcting attendance");
      return;
    }

    startTransition(async () => {
      try {
        const res = await markStudentAttendanceAction(
          correctionTarget.record.id,
          correctionTarget.newStatus,
          finalReason
        );
        if (res.success && res.record) {
          toast.success(
            `Attendance corrected to ${correctionTarget.newStatus} for ${correctionTarget.record.student_name}`
          );
          setRecords((prev) =>
            prev.map((r) => (r.id === correctionTarget.record.id ? res.record! : r))
          );
          updateCountsOnStatusChange(
            correctionTarget.record.status,
            correctionTarget.newStatus
          );
          setCorrectionTarget(null);
          setCustomReason("");
        } else {
          toast.error(res.error || "Failed to update attendance");
        }
      } catch {
        toast.error("Correction failed");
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

  // Bulk Selection Handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(records.map((r) => r.id)));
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

  const handleConfirmBulk = async () => {
    if (!bulkTarget || selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);

    startTransition(async () => {
      try {
        const res = await bulkMarkStudentAttendanceAction(ids, bulkTarget);
        if (res.success) {
          toast.success(`Successfully marked ${res.count} students as ${bulkTarget}`);
          setSelectedIds(new Set());
          setBulkTarget(null);
          await fetchFilteredRecords();
        } else {
          toast.error(res.error || "Failed to bulk mark attendance");
        }
      } catch {
        toast.error("Bulk action failed");
      }
    });
  };

  const turnoutPercentage =
    records.length > 0
      ? Math.round((counts.present / records.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <UserCheck className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Student Roll Call & Attendance</h1>
            </div>
            <p className="text-xs text-slate-500">
              Check in individual student participants, verify reporting times, and record official attendance status.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/attendance">
              <Button variant="outline" size="sm" className="text-xs">
                &larr; Attendance Home
              </Button>
            </Link>
            <Link href="/attendance/history">
              <Button variant="outline" size="sm" className="text-xs">
                Audit History
              </Button>
            </Link>
            <Link href="/attendance/reports">
              <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white text-xs">
                <FileSpreadsheet className="h-3.5 w-3.5 mr-1" />
                Export Reports
              </Button>
            </Link>
          </div>
        </div>

        {/* Live Metrics Summary Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Students</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{records.length}</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase">Present</span>
            <p className="text-xl font-bold text-emerald-900 mt-0.5">{counts.present}</p>
          </div>
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200/80">
            <span className="text-[11px] font-semibold text-rose-700 uppercase">Absent</span>
            <p className="text-xl font-bold text-rose-900 mt-0.5">{counts.absent}</p>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200/80">
            <span className="text-[11px] font-semibold text-amber-700 uppercase">Not Marked</span>
            <p className="text-xl font-bold text-amber-900 mt-0.5">{counts.notMarked}</p>
          </div>
          <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200/80">
            <span className="text-[11px] font-semibold text-indigo-700 uppercase">Turnout Rate</span>
            <p className="text-xl font-bold text-indigo-900 mt-0.5">{turnoutPercentage}%</p>
          </div>
        </div>
      </div>

      {/* Multi-Dimensional Filter Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                type="text"
                placeholder="Search by student name, STU code (e.g. STU-2026-00001), institution, or competition..."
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

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-1">
            {/* Event Day */}
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Event Day</label>
              <select
                value={selectedDay}
                onChange={(e) => {
                  setSelectedDay(e.target.value);
                  fetchFilteredRecords({ event_day: e.target.value === "ALL" ? "ALL" : Number(e.target.value) });
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Days (Day 1 - 3)</option>
                <option value="1">Day 1 (17 Dec 2026)</option>
                <option value="2">Day 2 (18 Dec 2026)</option>
                <option value="3">Day 3 (19 Dec 2026)</option>
              </select>
            </div>

            {/* Competition */}
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Competition</label>
              <select
                value={selectedComp}
                onChange={(e) => {
                  setSelectedComp(e.target.value);
                  fetchFilteredRecords({ competition_id: e.target.value });
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Competitions</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.competition_code}>
                    {c.competition_code} - {c.name_english}
                  </option>
                ))}
              </select>
            </div>

            {/* Venue */}
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Venue</label>
              <select
                value={selectedVenue}
                onChange={(e) => {
                  setSelectedVenue(e.target.value);
                  fetchFilteredRecords({ venue_id: e.target.value });
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Venues</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.venue_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Attendance Status */}
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Attendance Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  fetchFilteredRecords({ status: e.target.value });
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="PRESENT">Present Only</option>
                <option value="ABSENT">Absent Only</option>
                <option value="NOT_MARKED">Not Marked Only</option>
              </select>
            </div>

            {/* Reset Button */}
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

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="sticky top-4 z-20 rounded-xl bg-slate-900 text-white p-3 shadow-xl flex items-center justify-between gap-4 border border-slate-700 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-3">
            <span className="flex h-6 w-6 rounded-full bg-amber-500 text-slate-900 text-xs font-bold items-center justify-center">
              {selectedIds.size}
            </span>
            <span className="text-xs font-medium">Students Selected for Bulk Attendance</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setBulkTarget("PRESENT")}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
            >
              <Check className="h-3.5 w-3.5 mr-1" />
              Mark Present
            </Button>
            <Button
              size="sm"
              onClick={() => setBulkTarget("ABSENT")}
              className="bg-rose-600 hover:bg-rose-700 text-white text-xs h-8"
            >
              <X className="h-3.5 w-3.5 mr-1" />
              Mark Absent
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setBulkTarget("NOT_MARKED")}
              className="bg-slate-800 text-slate-200 hover:bg-slate-700 border-slate-600 text-xs h-8"
            >
              Reset to Not Marked
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedIds(new Set())}
              className="text-slate-400 hover:text-white text-xs h-8"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Main Student Attendance Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={records.length > 0 && selectedIds.size === records.length}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                  />
                </th>
                <th className="p-3">Student Participant</th>
                <th className="p-3">Institution & Branch</th>
                <th className="p-3">Competition & Schedule</th>
                <th className="p-3">Venue & Session</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">Quick Roll Call</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <UserCheck className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-medium text-slate-600">No student attendance records match the selected filters.</p>
                    <p className="text-xs text-slate-400 mt-1">Try resetting filters or adjusting search terms.</p>
                  </td>
                </tr>
              ) : (
                records.map((r) => {
                  const isSelected = selectedIds.has(r.id);
                  return (
                    <tr
                      key={r.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isSelected ? "bg-amber-50/40" : ""
                      }`}
                    >
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleRow(r.id)}
                          className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                        />
                      </td>

                      {/* Student Info */}
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{r.student_name}</div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px]">
                          <Badge variant="outline" className="font-mono text-[10px] bg-slate-50 text-slate-700 border-slate-300">
                            {r.student_code}
                          </Badge>
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-600">{r.class_name}</span>
                          <span className="text-slate-400">•</span>
                          <span className="text-amber-800 font-medium">{r.category_name}</span>
                        </div>
                      </td>

                      {/* Institution */}
                      <td className="p-3">
                        <div className="font-medium text-slate-800 max-w-[200px] truncate" title={r.institution_name}>
                          {r.institution_name}
                        </div>
                        {r.branch_name && (
                          <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                            {r.branch_name}
                          </div>
                        )}
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Parent: {r.parent_phone}
                        </div>
                      </td>

                      {/* Competition & Schedule */}
                      <td className="p-3">
                        <div className="font-medium text-slate-900">
                          {r.competition_code}: {r.competition_name_english}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {r.schedule_code} • Day {r.event_day}
                        </div>
                      </td>

                      {/* Venue & Session */}
                      <td className="p-3">
                        <div className="font-medium text-slate-800 flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[150px]">{r.venue_name}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {r.session} ({r.start_time})
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-3 text-center">
                        {r.status === "PRESENT" ? (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 gap-1 text-[11px]">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            PRESENT
                          </Badge>
                        ) : r.status === "ABSENT" ? (
                          <Badge className="bg-rose-100 text-rose-800 border-rose-300 gap-1 text-[11px]">
                            <XCircle className="h-3 w-3 text-rose-600" />
                            ABSENT
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-300 gap-1 text-[11px]">
                            <Clock className="h-3 w-3 text-slate-400" />
                            NOT MARKED
                          </Badge>
                        )}
                        {r.check_in_time && (
                          <div className="text-[10px] text-slate-400 mt-1 font-mono">
                            In: {new Date(r.check_in_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant={r.status === "PRESENT" ? "default" : "outline"}
                            onClick={() => handleQuickMark(r, "PRESENT")}
                            className={`h-7 px-2.5 text-xs font-semibold ${
                              r.status === "PRESENT"
                                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                                : "text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                            }`}
                          >
                            <Check className="h-3 w-3 mr-1" />
                            Present
                          </Button>

                          <Button
                            size="sm"
                            variant={r.status === "ABSENT" ? "default" : "outline"}
                            onClick={() => handleQuickMark(r, "ABSENT")}
                            className={`h-7 px-2.5 text-xs font-semibold ${
                              r.status === "ABSENT"
                                ? "bg-rose-600 hover:bg-rose-700 text-white"
                                : "text-rose-700 border-rose-300 hover:bg-rose-50"
                            }`}
                          >
                            <X className="h-3 w-3 mr-1" />
                            Absent
                          </Button>

                          {r.status !== "NOT_MARKED" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setCorrectionTarget({
                                  record: r,
                                  newStatus: r.status === "PRESENT" ? "ABSENT" : "PRESENT",
                                });
                                setCorrectionReason("Correcting previous attendance mark");
                              }}
                              className="h-7 w-7 p-0 text-slate-400 hover:text-slate-600"
                              title="Correct with Reason"
                            >
                              <Edit2 className="h-3 w-3" />
                            </Button>
                          )}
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

      {/* Dialog 1: Correction Reason Modal */}
      {correctionTarget && (
        <Dialog open={true} onOpenChange={() => setCorrectionTarget(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                Correct Attendance Record
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                You are updating attendance for{" "}
                <strong>{correctionTarget.record.student_name}</strong> ({correctionTarget.record.student_code}) from{" "}
                <Badge variant="outline" className="text-[10px] mx-1">
                  {correctionTarget.record.status}
                </Badge>{" "}
                to{" "}
                <Badge className="text-[10px] mx-1 bg-amber-600">
                  {correctionTarget.newStatus}
                </Badge>
                . Please select or state the audit reason.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2">
              <label className="text-xs font-semibold text-slate-700 block">Select Audit Reason</label>
              <div className="space-y-2">
                {[
                  "Student reported late after initial batch roll call",
                  "Accidentally marked present during early registration check",
                  "Identity confirmed via biometric badge verification",
                  "Participant withdrew due to health/emergency",
                  "Stage coordinator manual override after verbal confirmation",
                ].map((reasonText) => (
                  <button
                    key={reasonText}
                    type="button"
                    onClick={() => {
                      setCorrectionReason(reasonText);
                      setCustomReason("");
                    }}
                    className={`w-full text-left p-2 rounded-lg text-xs border transition-all ${
                      correctionReason === reasonText && !customReason
                        ? "border-amber-500 bg-amber-50 text-amber-900 font-medium"
                        : "border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    {reasonText}
                  </button>
                ))}
              </div>

              <div className="pt-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Or Custom Correction Note
                </label>
                <Input
                  type="text"
                  placeholder="Enter detailed reason for the audit ledger..."
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCorrectionTarget(null)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleConfirmCorrection}
                className="bg-amber-600 hover:bg-amber-700 text-white text-xs"
              >
                Confirm Correction
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog 2: Bulk Confirmation Modal */}
      {bulkTarget && (
        <Dialog open={true} onOpenChange={() => setBulkTarget(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-slate-900">
                Confirm Bulk Attendance Marking
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                You have selected <strong>{selectedIds.size} students</strong>. Are you sure you want to mark all selected records as{" "}
                <Badge
                  className={`text-[10px] mx-1 ${
                    bulkTarget === "PRESENT"
                      ? "bg-emerald-600"
                      : bulkTarget === "ABSENT"
                      ? "bg-rose-600"
                      : "bg-slate-700"
                  }`}
                >
                  {bulkTarget}
                </Badge>
                ?
              </DialogDescription>
            </DialogHeader>

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBulkTarget(null)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleConfirmBulk}
                className={`text-white text-xs ${
                  bulkTarget === "PRESENT"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : bulkTarget === "ABSENT"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-slate-800 hover:bg-slate-900"
                }`}
              >
                Apply Bulk {bulkTarget}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
