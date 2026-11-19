"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  CalendarDays,
  Clock,
  MapPin,
  ArrowLeft,
  Users,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Printer,
  Trash2,
  Edit,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  FileText,
} from "lucide-react";
import {
  CompetitionSchedule,
  ParticipantAllocation,
  ScheduleConflict,
  ScheduleStatus,
} from "@/types/schedule";
import {
  getScheduleByIdAction,
  updateScheduleAction,
  deleteScheduleAction,
  reorderAllocationAction,
} from "@/lib/schedules/actions";
import { toast } from "@/lib/toast";

export default function ScheduleSlotDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slotId = params?.id as string;

  const [schedule, setSchedule] = useState<CompetitionSchedule | null>(null);
  const [allocations, setAllocations] = useState<ParticipantAllocation[]>([]);
  const [conflicts, setConflicts] = useState<ScheduleConflict[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  // Status edit modal / state
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState<ScheduleStatus>("SCHEDULED");

  const loadSlot = () => {
    if (!slotId) return;
    setIsLoading(true);
    startTransition(async () => {
      const res = await getScheduleByIdAction(slotId);
      if (res.success && "schedule" in res && res.schedule) {
        setSchedule(res.schedule);
        setNewStatus(res.schedule.status);
        if ("allocations" in res && res.allocations) {
          setAllocations(res.allocations);
        }
        if ("conflicts" in res && res.conflicts) {
          setConflicts(res.conflicts);
        }
      } else {
        toast.error("Failed to load schedule slot details.");
      }
      setIsLoading(false);
    });
  };

  useEffect(() => {
    loadSlot();
  }, [slotId]);

  const handleStatusUpdate = async () => {
    if (!schedule) return;
    const res = await updateScheduleAction(schedule.id, { status: newStatus });
    if (res.success && res.schedule) {
      toast.success(`Schedule status updated to ${newStatus}.`);
      setSchedule(res.schedule);
      setIsEditingStatus(false);
    } else {
      toast.error(res.error || "Failed to update status.");
    }
  };

  const handleReorder = async (allocId: string, direction: "UP" | "DOWN") => {
    const res = await reorderAllocationAction(allocId, direction);
    if (res.success && res.allocations) {
      setAllocations(res.allocations);
      toast.success(`Participant stage sequence updated.`);
    } else {
      toast.error("Failed to reorder sequence.");
    }
  };

  const handleDelete = async () => {
    if (!schedule) return;
    if (
      !window.confirm(
        `Are you sure you want to cancel and delete slot ${schedule.slot_code}? This will release ${schedule.venue_name}.`
      )
    ) {
      return;
    }
    const res = await deleteScheduleAction(schedule.id);
    if (res.success) {
      toast.success(`Slot ${schedule.slot_code} removed.`);
      router.push("/event/schedules");
    } else {
      toast.error(res.error || "Failed to delete slot.");
    }
  };

  const handlePrintCallSheet = () => {
    window.print();
  };

  const getStatusBadge = (status: ScheduleStatus) => {
    switch (status) {
      case "SCHEDULED":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "RESCHEDULED":
        return "bg-amber-50 text-amber-800 border-amber-200 font-semibold";
      case "DRAFT":
        return "bg-slate-100 text-slate-700 border-slate-200";
      case "CANCELLED":
        return "bg-rose-50 text-rose-700 border-rose-200 line-through";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 text-center">
        <RefreshCw className="w-8 h-8 animate-spin text-[#426C5B] mx-auto mb-3" />
        <p className="text-sm font-medium text-[#1F2923]">Loading schedule slot console...</p>
      </div>
    );
  }

  if (!schedule) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-4">
        <h2 className="text-lg font-bold text-[#1F2923]">Schedule Slot Not Found</h2>
        <p className="text-sm text-[#52635B]">
          The requested schedule slot could not be located in the database.
        </p>
        <Link
          href="/event/schedules"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#426C5B] text-white rounded-xl text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Schedules
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto">
      {/* Header & Breadcrumb */}
      <div>
        <Link
          href="/event/schedules"
          className="inline-flex items-center gap-1.5 text-xs text-[#52635B] hover:text-[#426C5B] transition-colors mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Master Timetable
        </Link>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8E4] pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#F0F4F2] text-[#426C5B] border border-[#E2E8E4]">
                {schedule.slot_code}
              </span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full border ${getStatusBadge(
                  schedule.status
                )}`}
              >
                {schedule.status}
              </span>
              <span className="text-xs text-[#52635B]">
                Day {schedule.event_day} • {schedule.session}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1F2923]">
              {schedule.competition_name_english}
            </h1>
            <p className="text-sm text-[#52635B] mt-0.5">
              {schedule.competition_name_telugu} ({schedule.competition_code})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/event/schedules/${schedule.id}/reschedule`}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-50 border border-amber-300 rounded-xl text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
            >
              <CalendarDays className="w-3.5 h-3.5 text-amber-800" />
              Reschedule Slot
            </Link>

            <Link
              href={`/event/schedules/${schedule.id}/teachers`}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2] transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-[#52635B]" />
              Assign Teachers
            </Link>

            <button
              onClick={() => setIsEditingStatus(!isEditingStatus)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2] transition-colors"
            >
              <Edit className="w-3.5 h-3.5 text-[#52635B]" />
              Change Status
            </button>

            <button
              onClick={handlePrintCallSheet}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2] transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-[#52635B]" />
              Print Call Sheet
            </button>

            <button
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-rose-200 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Cancel Slot
            </button>
          </div>
        </div>
      </div>

      {/* Status Editor Banner (When toggled) */}
      {isEditingStatus && (
        <div className="p-4 bg-white border border-[#426C5B] rounded-xl flex items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[#1F2923]">Update Slot Operational Status:</span>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as ScheduleStatus)}
              className="px-3 py-1.5 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs font-medium text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="SCHEDULED">SCHEDULED</option>
              <option value="RESCHEDULED">RESCHEDULED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsEditingStatus(false)}
              className="px-3 py-1 rounded-lg border border-[#E2E8E4] text-xs text-[#52635B] hover:bg-[#F0F4F2]"
            >
              Dismiss
            </button>
            <button
              onClick={handleStatusUpdate}
              className="px-3 py-1 rounded-lg bg-[#426C5B] text-white text-xs font-semibold hover:bg-[#35584A]"
            >
              Save Status
            </button>
          </div>
        </div>
      )}

      {/* Grid of Key Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Venue Information */}
        <div className="bg-white rounded-xl border border-[#E2E8E4] p-4 space-y-2 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#426C5B] flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" />
            Allocated Custom Venue
          </span>
          <h3 className="text-base font-bold text-[#1F2923]">{schedule.venue_name}</h3>
          <p className="text-xs text-[#52635B]">
            Code: <strong className="font-mono text-[#1F2923]">{schedule.venue_code}</strong>
          </p>
          <p className="text-xs text-[#52635B]">
            Type: {schedule.venue_type} • Location: {schedule.venue_location || "Campus Grounds"}
          </p>
        </div>

        {/* Operational Timings */}
        <div className="bg-white rounded-xl border border-[#E2E8E4] p-4 space-y-2 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#426C5B] flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Interval & Duration
          </span>
          <div className="text-base font-mono font-bold text-[#1F2923]">
            {schedule.start_time} - {schedule.end_time}
          </div>
          <div className="text-xs text-[#52635B] flex items-center justify-between">
            <span>Duration: {schedule.expected_duration_minutes}m</span>
            <span>Buffer: {schedule.buffer_minutes}m</span>
          </div>
          <p className="text-xs text-[#52635B]">Date: {schedule.event_date}</p>
        </div>

        {/* Cutoff & Backstage Reporting */}
        <div className="bg-white rounded-xl border border-[#E2E8E4] p-4 space-y-2 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Operational Windows
          </span>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#52635B]">T-10m Desk Cutoff:</span>
            <span className="font-mono font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
              {schedule.registration_cutoff_time}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#52635B]">T-30m Reporting:</span>
            <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              {schedule.reporting_time}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs pt-1 border-t border-[#F0F4F2]">
            <span className="text-[#52635B]">Stage Count:</span>
            <span className="font-semibold text-[#1F2923]">
              {allocations.length} Performance{allocations.length !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
      </div>

      {/* Stage Notes if present */}
      {schedule.stage_manager_notes && (
        <div className="bg-[#F0F4F2] border border-[#E2E8E4] rounded-xl p-3.5 text-xs text-[#1F2923]">
          <span className="font-semibold text-[#426C5B] block mb-0.5">
            Stage Manager & Technical Instructions:
          </span>
          {schedule.stage_manager_notes}
        </div>
      )}

      {/* Conflict Advisories if any */}
      {conflicts.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-800" />
            Schedule Advisories ({conflicts.length})
          </div>
          <div className="space-y-1 pl-6">
            {conflicts.map((c, i) => (
              <div key={i} className="text-xs text-amber-900">
                • <strong>{c.title}:</strong> {c.description}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Participant Performance Sequence Table */}
      <div className="bg-white rounded-xl border border-[#E2E8E4] overflow-hidden shadow-xs space-y-0">
        <div className="p-4 border-b border-[#E2E8E4] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAFCFB]">
          <div>
            <h2 className="text-sm font-bold text-[#1F2923] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#426C5B]" />
              Participant Stage Performance Order (Sequence 1..N)
            </h2>
            <p className="text-xs text-[#52635B] mt-0.5">
              Live token order for stage calls, reporting, and performance tracking
            </p>
          </div>
          <div className="text-xs text-[#52635B]">
            Total Allocated: <strong className="text-[#1F2923]">{allocations.length}</strong>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F0F4F2] text-[#1F2923] font-semibold border-b border-[#E2E8E4]">
              <tr>
                <th className="py-3 px-3 text-center w-14">Token #</th>
                <th className="py-3 px-4">Reg Code</th>
                <th className="py-3 px-4">Participant / Team Name</th>
                <th className="py-3 px-4">Institution</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Est. Time</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Reorder Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F4F2] text-[#1F2923]">
              {allocations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#52635B]">
                    No participants or teams registered yet for this competition.
                  </td>
                </tr>
              ) : (
                allocations.map((alloc, idx) => (
                  <tr key={alloc.id} className="hover:bg-[#FAFCFB] transition-colors">
                    <td className="py-3 px-3 text-center font-mono font-bold text-[#426C5B]">
                      #{alloc.slot_number}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-slate-700">
                      {alloc.registration_code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#1F2923]">
                        {alloc.participant_type === "TEAM"
                          ? alloc.team_name || "Team Entry"
                          : alloc.student_name || "Student Participant"}
                      </div>
                      <div className="text-[10px] text-gray-500 font-mono">
                        {alloc.participant_type === "TEAM" ? alloc.team_code : alloc.student_code}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#52635B] max-w-[200px] truncate">
                      {alloc.institution_name}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                          alloc.participant_type === "TEAM"
                            ? "bg-purple-50 text-purple-700 border border-purple-200"
                            : "bg-teal-50 text-teal-700 border border-teal-200"
                        }`}
                      >
                        {alloc.participant_type}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[#52635B]">
                      {alloc.allocated_start_time || "—"}
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium border border-slate-200">
                        {alloc.allocation_status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          disabled={idx === 0}
                          onClick={() => handleReorder(alloc.id, "UP")}
                          className="p-1 rounded hover:bg-[#F0F4F2] disabled:opacity-30 disabled:hover:bg-transparent"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5 text-[#52635B]" />
                        </button>
                        <button
                          disabled={idx === allocations.length - 1}
                          onClick={() => handleReorder(alloc.id, "DOWN")}
                          className="p-1 rounded hover:bg-[#F0F4F2] disabled:opacity-30 disabled:hover:bg-transparent"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5 text-[#52635B]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
