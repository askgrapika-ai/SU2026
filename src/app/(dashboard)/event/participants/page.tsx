"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  Users,
  Clock,
  MapPin,
  CalendarDays,
  Search,
  Filter,
  ArrowUp,
  ArrowDown,
  Printer,
  Download,
  CheckCircle2,
  AlertCircle,
  PlayCircle,
  ChevronRight,
  ArrowLeft,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import {
  ParticipantAllocation,
  CompetitionSchedule,
} from "@/types/schedule";
import {
  getParticipantAllocationsAction,
  getSchedulesAction,
  reorderAllocationAction,
} from "@/lib/schedules/actions";
import { toast } from "@/lib/toast";

export default function ParticipantAllocationPage() {
  const [schedules, setSchedules] = useState<CompetitionSchedule[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [allocations, setAllocations] = useState<ParticipantAllocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  // Load schedules dropdown list
  useEffect(() => {
    async function fetchSchedules() {
      const res = await getSchedulesAction();
      if (res.success && res.schedules) {
        setSchedules(res.schedules);
      }
    }
    fetchSchedules();
  }, []);

  // Load allocations
  const loadAllocations = () => {
    setIsLoading(true);
    startTransition(async () => {
      const res = await getParticipantAllocationsAction({
        schedule_id: selectedSlotId === "ALL" ? undefined : selectedSlotId,
        query: searchQuery,
      });

      if (res.success && res.allocations) {
        let list = res.allocations;
        if (statusFilter !== "ALL") {
          list = list.filter((a) => a.allocation_status === statusFilter);
        }
        setAllocations(list);
      } else {
        toast.error("Failed to load stage allocations.");
      }
      setIsLoading(false);
    });
  };

  useEffect(() => {
    loadAllocations();
  }, [selectedSlotId, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadAllocations();
  };

  const handleReorder = async (allocId: string, direction: "UP" | "DOWN") => {
    const res = await reorderAllocationAction(allocId, direction);
    if (res.success && res.allocations) {
      // Re-filter if necessary
      let list = res.allocations;
      if (statusFilter !== "ALL") {
        list = list.filter((a) => a.allocation_status === statusFilter);
      }
      setAllocations(list);
      toast.success("Stage performance sequence updated.");
    } else {
      toast.error("Failed to update sequence.");
    }
  };

  const handleExportCSV = () => {
    if (!allocations.length) {
      toast.error("No participant allocations to export.");
      return;
    }

    const headers = [
      "Token Order",
      "Registration Code",
      "Participant / Team Name",
      "Type",
      "Institution",
      "Competition Slot",
      "Competition Name",
      "Est. Performance Time",
      "Status",
    ];

    const rows = allocations.map((a) => [
      `#${a.slot_number}`,
      a.registration_code,
      `"${((a.participant_type === "TEAM" ? a.team_name : a.student_name) || "").replace(/"/g, '""')}"`,
      a.participant_type,
      `"${a.institution_name.replace(/"/g, '""')}"`,
      a.slot_code || "",
      `"${(a.competition_name || "").replace(/"/g, '""')}"`,
      a.allocated_start_time || "",
      a.allocation_status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `BSU2026_Stage_Call_Sheet_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Stage call sheet exported to CSV successfully.");
  };

  // Aggregations
  const totalAllocated = allocations.length;
  const performingCount = allocations.filter((a) => a.allocation_status === "PERFORMING").length;
  const calledCount = allocations.filter((a) => a.allocation_status === "CALLED").length;
  const completedCount = allocations.filter((a) => a.allocation_status === "COMPLETED").length;

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8E4] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#426C5B] mb-1">
            <span className="inline-block w-2 h-2 rounded-full bg-[#426C5B]"></span>
            Phase 8 • Backstage Stage Operations
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2923]">
            Participant Stage Allocation & Call Sheet
          </h1>
          <p className="text-sm text-[#52635B] mt-0.5">
            వేదిక ప్రదర్శన వరుస క్రమం — Token sequencing (1..N), reporting windows, and live backstage call management
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/event/schedules"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2] transition-colors"
          >
            <CalendarDays className="w-3.5 h-3.5 text-[#52635B]" />
            Master Timetable
          </Link>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2] transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-[#52635B]" />
            Print Call Sheet
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#426C5B] text-white rounded-xl text-xs font-semibold shadow hover:bg-[#35584A] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export Call Sheet (CSV)
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-xl border border-[#E2E8E4] shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52635B]">
            Total Allocated
          </span>
          <div className="text-2xl font-bold text-[#1F2923] mt-1">{totalAllocated}</div>
          <span className="text-[11px] text-[#52635B]">Stage tokens generated</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-emerald-200 bg-emerald-50/30 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
            <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
            On Stage Now
          </span>
          <div className="text-2xl font-bold text-emerald-800 mt-1">{performingCount}</div>
          <span className="text-[11px] text-emerald-700">Currently performing</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-amber-200 bg-amber-50/30 shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
            Next In Queue (Called)
          </span>
          <div className="text-2xl font-bold text-amber-800 mt-1">{calledCount}</div>
          <span className="text-[11px] text-amber-700">Backstage ready</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-[#E2E8E4] shadow-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52635B] flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#426C5B]" />
            Completed
          </span>
          <div className="text-2xl font-bold text-[#1F2923] mt-1">{completedCount}</div>
          <span className="text-[11px] text-[#52635B]">Concluded performances</span>
        </div>
      </div>

      {/* Filter and Selection Bar */}
      <div className="bg-white border border-[#E2E8E4] rounded-xl p-4 space-y-3 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Schedule Slot Dropdown */}
          <div className="md:col-span-1">
            <label className="block text-xs font-semibold text-[#1F2923] mb-1">
              Filter by Scheduled Slot
            </label>
            <select
              value={selectedSlotId}
              onChange={(e) => setSelectedSlotId(e.target.value)}
              className="w-full px-3 py-1.5 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
            >
              <option value="ALL">All Competitions & Slots ({schedules.length})</option>
              {schedules.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.slot_code} — {s.competition_code} ({s.venue_name}) [Day {s.event_day}]
                </option>
              ))}
            </select>
          </div>

          {/* Search Box */}
          <div className="md:col-span-1">
            <label className="block text-xs font-semibold text-[#1F2923] mb-1">
              Search Participant or School
            </label>
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Name, reg code, or institution..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
              />
            </form>
          </div>

          {/* Status Filter */}
          <div className="md:col-span-1">
            <label className="block text-xs font-semibold text-[#1F2923] mb-1">
              Stage Call Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-1.5 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
            >
              <option value="ALL">All Call Statuses</option>
              <option value="ALLOCATED">ALLOCATED (Queued)</option>
              <option value="CALLED">CALLED (Backstage)</option>
              <option value="PERFORMING">PERFORMING (On Stage)</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="ABSENT">ABSENT</option>
            </select>
          </div>
        </div>
      </div>

      {/* Allocations Table */}
      <div className="bg-white rounded-xl border border-[#E2E8E4] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F0F4F2] text-[#1F2923] font-semibold border-b border-[#E2E8E4]">
              <tr>
                <th className="py-3 px-3 text-center w-14">Token</th>
                <th className="py-3 px-4">Reg Code</th>
                <th className="py-3 px-4">Participant / Team Name</th>
                <th className="py-3 px-4">Institution</th>
                <th className="py-3 px-3">Slot & Venue</th>
                <th className="py-3 px-3">Est. Time</th>
                <th className="py-3 px-3">Call Status</th>
                <th className="py-3 px-3 text-right">Reorder Queue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F4F2] text-[#1F2923]">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#52635B]">
                    <RefreshCw className="w-6 h-6 animate-spin text-[#426C5B] mx-auto mb-2" />
                    Loading participant stage allocations...
                  </td>
                </tr>
              ) : allocations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#52635B]">
                    No participant allocations found matching current filters.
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
                        {alloc.participant_type === "TEAM" ? alloc.team_code : alloc.student_code} •{" "}
                        <span
                          className={
                            alloc.participant_type === "TEAM"
                              ? "text-purple-700"
                              : "text-teal-700"
                          }
                        >
                          {alloc.participant_type}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#52635B] max-w-[200px] truncate">
                      {alloc.institution_name}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-mono text-[11px] text-[#426C5B] font-semibold block">
                        {alloc.slot_code || "—"}
                      </span>
                      <span className="text-[10px] text-gray-500 truncate block">
                        {alloc.competition_name || "Competition Slot"}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono font-medium text-[#1F2923]">
                      {alloc.allocated_start_time || "—"}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium border ${
                          alloc.allocation_status === "PERFORMING"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-300 animate-pulse font-semibold"
                            : alloc.allocation_status === "CALLED"
                            ? "bg-amber-50 text-amber-700 border-amber-300 font-semibold"
                            : alloc.allocation_status === "COMPLETED"
                            ? "bg-slate-100 text-slate-700 border-slate-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}
                      >
                        {alloc.allocation_status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          disabled={idx === 0}
                          onClick={() => handleReorder(alloc.id, "UP")}
                          className="p-1 rounded hover:bg-[#F0F4F2] disabled:opacity-30 disabled:hover:bg-transparent"
                          title="Move Token Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5 text-[#52635B]" />
                        </button>
                        <button
                          disabled={idx === allocations.length - 1}
                          onClick={() => handleReorder(alloc.id, "DOWN")}
                          className="p-1 rounded hover:bg-[#F0F4F2] disabled:opacity-30 disabled:hover:bg-transparent"
                          title="Move Token Down"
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
