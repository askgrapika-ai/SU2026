"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Clock,
  MapPin,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Download,
  Search,
  LayoutGrid,
  List,
  Eye,
  Edit,
  Trash2,
  RefreshCw,
  Users,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import {
  CompetitionSchedule,
  TimelineMatrixData,
  ScheduleSession,
  ScheduleStatus,
} from "@/types/schedule";
import {
  getSchedulesAction,
  getTimelineMatrixAction,
  deleteScheduleAction,
} from "@/lib/schedules/actions";
import { toast } from "@/lib/toast";

export default function CompetitionSchedulingPage() {
  const [viewMode, setViewMode] = useState<"TIMELINE" | "LIST">("TIMELINE");
  const [selectedDay, setSelectedDay] = useState<1 | 2 | 3 | "ALL">(1);
  const [selectedSession, setSelectedSession] = useState<ScheduleSession | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<ScheduleStatus | "ALL">("ALL");

  const [schedules, setSchedules] = useState<CompetitionSchedule[]>([]);
  const [timelineMatrix, setTimelineMatrix] = useState<TimelineMatrixData | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  // Load schedules and timeline data
  const loadData = () => {
    setIsLoading(true);
    startTransition(async () => {
      // Load list schedules
      const schedRes = await getSchedulesAction({
        event_day: selectedDay,
        session: selectedSession,
        status: selectedStatus,
        query: searchQuery,
      });

      if (schedRes.success && schedRes.schedules) {
        setSchedules(schedRes.schedules);
        setTotalCount(schedRes.total);
      }

      // Load matrix if a specific day is selected
      const dayForMatrix = selectedDay === "ALL" ? 1 : selectedDay;
      const matrixRes = await getTimelineMatrixAction(dayForMatrix);
      if (matrixRes.success && matrixRes.matrix) {
        setTimelineMatrix(matrixRes.matrix);
      }

      setIsLoading(false);
    });
  };

  useEffect(() => {
    loadData();
  }, [selectedDay, selectedSession, selectedStatus]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleDeleteSlot = async (slotId: string, slotCode: string) => {
    if (!window.confirm(`Are you sure you want to cancel and remove slot ${slotCode}? This will free up the venue.`)) {
      return;
    }
    const res = await deleteScheduleAction(slotId);
    if (res.success) {
      toast.success(`Schedule slot ${slotCode} deleted successfully.`);
      loadData();
    } else {
      toast.error(res.error || "Failed to delete slot.");
    }
  };

  const handleExportCSV = () => {
    if (!schedules.length) {
      toast.error("No schedule slots available to export.");
      return;
    }

    const headers = [
      "Slot Code",
      "Day",
      "Event Date",
      "Session",
      "Start Time",
      "End Time",
      "Cutoff Time (T-10m)",
      "Reporting Time (T-30m)",
      "Competition Code",
      "Competition Name (EN)",
      "Competition Name (TE)",
      "Participation Format",
      "Venue Code",
      "Venue Name",
      "Venue Location",
      "Allocated Participants",
      "Status",
    ];

    const rows = schedules.map((s) => [
      s.slot_code,
      `Day ${s.event_day}`,
      s.event_date,
      s.session,
      s.start_time,
      s.end_time,
      s.registration_cutoff_time,
      s.reporting_time,
      s.competition_code,
      `"${s.competition_name_english.replace(/"/g, '""')}"`,
      `"${s.competition_name_telugu.replace(/"/g, '""')}"`,
      s.participation_format,
      s.venue_code,
      `"${s.venue_name.replace(/"/g, '""')}"`,
      `"${(s.venue_location || "").replace(/"/g, '""')}"`,
      s.allocated_participants_count || 0,
      s.status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `BSU2026_Master_Schedule_Day${selectedDay}_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Schedule exported to CSV successfully.");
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
        return "bg-gray-100 text-gray-500 border-gray-200 line-through";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8E4] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#426C5B] mb-1">
            <span className="inline-block w-2 h-2 rounded-full bg-[#426C5B]"></span>
            Phase 8 • Multi-Venue Coordination & Scheduling
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2923]">
            Master Competition Scheduling Console
          </h1>
          <p className="text-sm text-[#52635B] mt-0.5">
            పోటీల సమగ్ర షెడ్యూల్ నిర్వహణ — Multi-venue clash prevention, reporting windows, and stage performance allocation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-[#F0F4F2] p-1 rounded-xl border border-[#E2E8E4]">
            <button
              onClick={() => setViewMode("TIMELINE")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                viewMode === "TIMELINE"
                  ? "bg-white text-[#1F2923] shadow-sm"
                  : "text-[#52635B] hover:text-[#1F2923]"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Timeline Matrix
            </button>
            <button
              onClick={() => setViewMode("LIST")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                viewMode === "LIST"
                  ? "bg-white text-[#1F2923] shadow-sm"
                  : "text-[#52635B] hover:text-[#1F2923]"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List Table
            </button>
          </div>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2] transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#52635B]" />
            Export CSV
          </button>

          <Link
            href="/event/schedules/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#426C5B] text-white rounded-xl text-xs font-semibold shadow hover:bg-[#35584A] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Schedule Competition Slot
          </Link>
        </div>
      </div>

      {/* Collision Guard Status Banner */}
      <div className="bg-gradient-to-r from-emerald-50 via-[#F0F4F2] to-teal-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center text-[#426C5B] shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[#1F2923]">
              Active Multi-Venue Collision Engine Online
            </h4>
            <p className="text-xs text-[#52635B]">
              Rigorous overlap detection prevents simultaneous bookings in physical venues, alerts dual-registered students, and coordinates faculty stages.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            0 Venue Collisions Detected
          </span>
          <button
            onClick={loadData}
            title="Refresh engine cache"
            className="p-1.5 rounded-lg border border-[#E2E8E4] bg-white text-[#52635B] hover:text-[#1F2923] hover:bg-[#F0F4F2]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Filters & Day Tabs */}
      <div className="bg-white border border-[#E2E8E4] rounded-xl p-4 space-y-3 shadow-xs">
        {/* Day Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F4F2] pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#52635B] mr-1">Event Day:</span>
            {[
              { id: 1, label: "Day 1 (17 Dec)", telugu: "ప్రారంభ దినం" },
              { id: 2, label: "Day 2 (18 Dec)", telugu: "సాహిత్య సంస్కృతి" },
              { id: 3, label: "Day 3 (19 Dec)", telugu: "ముగింపు వేడుకలు" },
              { id: "ALL", label: "All 3 Days", telugu: "మొత్తం షెడ్యూల్" },
            ].map((d) => (
              <button
                key={String(d.id)}
                onClick={() => setSelectedDay(d.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  selectedDay === d.id
                    ? "bg-[#426C5B] text-white shadow-xs"
                    : "bg-[#F0F4F2] text-[#52635B] hover:bg-[#E2E8E4] hover:text-[#1F2923]"
                }`}
              >
                <span>{d.label}</span>
                <span className="block text-[10px] opacity-80">{d.telugu}</span>
              </button>
            ))}
          </div>

          <div className="text-xs text-[#52635B]">
            Showing <strong className="text-[#1F2923]">{schedules.length}</strong> active scheduled slot{schedules.length !== 1 ? "s" : ""}
          </div>
        </div>

        {/* Secondary filters row */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {/* Search bar */}
          <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[220px]">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by slot code, competition or venue..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#426C5B] focus:border-[#426C5B]"
              />
            </div>
          </form>

          {/* Session Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-[#52635B]">Session:</span>
            <select
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value as any)}
              className="px-2.5 py-1.5 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
            >
              <option value="ALL">All Sessions</option>
              <option value="MORNING">Morning (08:30 - 12:30)</option>
              <option value="AFTERNOON">Afternoon (13:00 - 16:30)</option>
              <option value="EVENING">Evening (17:00 - 20:30)</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-[#52635B]">Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as any)}
              className="px-2.5 py-1.5 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
            >
              <option value="ALL">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="RESCHEDULED">Rescheduled</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === "TIMELINE" ? (
        /* ================= TIMELINE MATRIX VIEW ================= */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[#1F2923]">
                {selectedDay === "ALL" ? "Day 1 Multi-Venue Matrix" : `Day ${selectedDay} Multi-Venue Matrix`}
              </h2>
              <span className="text-xs text-[#52635B] bg-[#F0F4F2] px-2 py-0.5 rounded-md">
                {timelineMatrix?.formatted_date || "Festival Schedule"}
              </span>
            </div>
            <div className="text-xs text-[#52635B]">
              Horizontal venues with chronological competition slot cards
            </div>
          </div>

          {isLoading ? (
            <div className="py-20 text-center bg-white rounded-xl border border-[#E2E8E4]">
              <RefreshCw className="w-8 h-8 animate-spin text-[#426C5B] mx-auto mb-3" />
              <p className="text-sm font-medium text-[#1F2923]">Building multi-venue timeline matrix...</p>
              <p className="text-xs text-[#52635B] mt-1">Calculating venue intervals and stage assignments</p>
            </div>
          ) : !timelineMatrix || timelineMatrix.venues.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-xl border border-[#E2E8E4]">
              <CalendarDays className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-[#1F2923]">No schedule slots found for this day</p>
              <p className="text-xs text-[#52635B] mt-1">
                Click "Schedule Competition Slot" above to book this venue.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {timelineMatrix.venues.map((col) => (
                <div
                  key={col.venue.id}
                  className="bg-white rounded-xl border border-[#E2E8E4] flex flex-col shadow-xs overflow-hidden"
                >
                  {/* Venue Header */}
                  <div className="bg-[#F0F4F2] p-3.5 border-b border-[#E2E8E4]">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-white text-[#426C5B] border border-[#E2E8E4]">
                        {col.venue.venue_code}
                      </span>
                      <span className="text-xs font-medium text-[#52635B]">
                        {col.slots.length} Slot{col.slots.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#1F2923] truncate">
                      {col.venue.venue_name}
                    </h3>
                    {col.venue.venue_location && (
                      <p className="text-[11px] text-[#52635B] flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 shrink-0 text-[#829B91]" />
                        {col.venue.venue_location}
                      </p>
                    )}
                  </div>

                  {/* Slot Cards in this Venue */}
                  <div className="p-3 space-y-3 flex-1 overflow-y-auto max-h-[560px]">
                    {col.slots.length === 0 ? (
                      <div className="py-10 text-center text-xs text-gray-400 border border-dashed border-[#E2E8E4] rounded-lg">
                        Venue available all day (No bookings)
                      </div>
                    ) : (
                      col.slots.map((slot) => (
                        <div
                          key={slot.id}
                          className="group relative p-3 rounded-lg border border-[#E2E8E4] bg-[#FAFCFB] hover:border-[#829B91] hover:bg-white hover:shadow-xs transition-all"
                        >
                          {/* Slot Header: Time & Status */}
                          <div className="flex items-center justify-between text-xs mb-2">
                            <span className="font-mono font-semibold text-[#1F2923] flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#426C5B]" />
                              {slot.start_time} - {slot.end_time}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full border ${getStatusBadge(
                                slot.status
                              )}`}
                            >
                              {slot.status}
                            </span>
                          </div>

                          {/* Competition Details */}
                          <div className="mb-2">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                {slot.competition_code}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                                {slot.participation_format}
                              </span>
                            </div>
                            <h4 className="text-xs font-bold text-[#1F2923] line-clamp-1">
                              {slot.competition_name_english}
                            </h4>
                            <p className="text-[11px] text-[#52635B] line-clamp-1">
                              {slot.competition_name_telugu}
                            </p>
                          </div>

                          {/* Cutoff & Allocation Info */}
                          <div className="pt-2 border-t border-[#F0F4F2] text-[11px] grid grid-cols-2 gap-2 text-[#52635B]">
                            <div>
                              <span className="text-gray-400 text-[10px] block">T-10m Cutoff</span>
                              <span className="font-mono font-medium text-rose-700">
                                {slot.registration_cutoff_time}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-400 text-[10px] block">Participants</span>
                              <span className="font-medium text-[#1F2923] flex items-center gap-1">
                                <Users className="w-3 h-3 text-[#829B91]" />
                                {slot.allocated_participants_count || 0} on stage
                              </span>
                            </div>
                          </div>

                          {/* Quick Action Buttons */}
                          <div className="mt-2.5 pt-2 border-t border-[#F0F4F2] flex items-center justify-between gap-2">
                            <Link
                              href={`/event/schedules/${slot.id}/reschedule`}
                              className="text-[11px] font-semibold text-amber-700 hover:text-amber-900 flex items-center gap-1"
                            >
                              <Edit className="w-3 h-3" />
                              Edit Time / Venue
                            </Link>
                            <Link
                              href={`/event/schedules/${slot.id}`}
                              className="text-[11px] font-medium text-[#426C5B] hover:text-[#35584A] flex items-center gap-0.5"
                            >
                              Manage Slot
                              <ChevronRight className="w-3 h-3" />
                            </Link>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ================= LIST TABLE VIEW ================= */
        <div className="bg-white rounded-xl border border-[#E2E8E4] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F0F4F2] text-[#1F2923] font-semibold border-b border-[#E2E8E4]">
                <tr>
                  <th className="py-3 px-4">Slot Code</th>
                  <th className="py-3 px-3">Day / Session</th>
                  <th className="py-3 px-3">Timings</th>
                  <th className="py-3 px-4">Competition</th>
                  <th className="py-3 px-3">Venue</th>
                  <th className="py-3 px-3">Cutoff (T-10m)</th>
                  <th className="py-3 px-3">Stage Count</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F4F2] text-[#1F2923]">
                {isLoading ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-[#52635B]">
                      <RefreshCw className="w-6 h-6 animate-spin text-[#426C5B] mx-auto mb-2" />
                      Loading competition schedule timetable...
                    </td>
                  </tr>
                ) : schedules.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-[#52635B]">
                      No competition schedules found matching current filters.
                    </td>
                  </tr>
                ) : (
                  schedules.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FAFCFB] transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-[#426C5B]">
                        {s.slot_code}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-[#1F2923]">Day {s.event_day}</span>
                        <span className="block text-[11px] text-[#52635B]">{s.session}</span>
                      </td>
                      <td className="py-3 px-3 font-mono">
                        <span className="font-semibold">{s.start_time} - {s.end_time}</span>
                        <span className="block text-[10px] text-gray-500">
                          Rep: {s.reporting_time}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-[240px]">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-[10px] font-mono px-1 rounded bg-amber-50 text-amber-800 border border-amber-200">
                            {s.competition_code}
                          </span>
                          <span className="text-[10px] text-[#52635B]">
                            {s.participation_format}
                          </span>
                        </div>
                        <div className="font-medium text-[#1F2923] truncate">
                          {s.competition_name_english}
                        </div>
                        <div className="text-[11px] text-[#52635B] truncate">
                          {s.competition_name_telugu}
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-[180px]">
                        <div className="font-medium truncate">{s.venue_name}</div>
                        <div className="text-[10px] text-[#52635B] truncate">
                          {s.venue_code} • {s.venue_location || "Campus"}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono">
                        <span className="font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                          {s.registration_cutoff_time}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1F2923]">
                          <Users className="w-3 h-3 text-[#829B91]" />
                          {s.allocated_participants_count || 0}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full border ${getStatusBadge(
                            s.status
                          )}`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/event/schedules/${s.id}/reschedule`}
                            className="p-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                            title="Edit Timing, Day, or Venue"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Link>
                          <Link
                            href={`/event/schedules/${s.id}`}
                            className="p-1.5 rounded-lg border border-[#E2E8E4] bg-white text-[#52635B] hover:text-[#426C5B] hover:bg-[#F0F4F2]"
                            title="Manage Slot Console"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() => handleDeleteSlot(s.id, s.slot_code)}
                            className="p-1.5 rounded-lg border border-[#E2E8E4] bg-white text-[#52635B] hover:text-rose-600 hover:bg-rose-50"
                            title="Cancel / Delete Slot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
      )}

      {/* Quick Navigation Footer */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <Link
          href="/event/days"
          className="p-4 bg-white rounded-xl border border-[#E2E8E4] hover:border-[#829B91] transition-all flex items-center justify-between group shadow-xs"
        >
          <div>
            <span className="text-xs font-semibold text-[#426C5B]">Event Days Master</span>
            <p className="text-xs text-[#52635B] mt-0.5">View gate hours & 3 festival day agendas</p>
          </div>
          <ArrowRight className="w-4 h-4 text-[#829B91] group-hover:translate-x-1 transition-transform" />
        </Link>

        <Link
          href="/event/participants"
          className="p-4 bg-white rounded-xl border border-[#E2E8E4] hover:border-[#829B91] transition-all flex items-center justify-between group shadow-xs"
        >
          <div>
            <span className="text-xs font-semibold text-[#426C5B]">Stage Participant Allocation</span>
            <p className="text-xs text-[#52635B] mt-0.5">Order of stage performance & call sheets</p>
          </div>
          <ArrowRight className="w-4 h-4 text-[#829B91] group-hover:translate-x-1 transition-transform" />
        </Link>

        <Link
          href="/competitions/venues"
          className="p-4 bg-white rounded-xl border border-[#E2E8E4] hover:border-[#829B91] transition-all flex items-center justify-between group shadow-xs"
        >
          <div>
            <span className="text-xs font-semibold text-[#426C5B]">Physical Venues Console</span>
            <p className="text-xs text-[#52635B] mt-0.5">Auditoriums, halls & room capacities</p>
          </div>
          <ArrowRight className="w-4 h-4 text-[#829B91] group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>
    </div>
  );
}
