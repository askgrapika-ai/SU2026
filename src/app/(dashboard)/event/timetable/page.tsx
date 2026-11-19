"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Printer,
  Download,
  Filter,
  ArrowRight,
  ShieldCheck,
  Search,
  CheckCircle2,
  Calendar,
  Layers,
  ChevronRight,
  Plus,
} from "lucide-react";
import { CompetitionSchedule, ScheduleSession } from "@/types/schedule";
import { getSchedulesAction, getEventDaysAction } from "@/lib/schedules/actions";
import { toast } from "@/lib/toast";

export default function DayWiseTimetablePage() {
  const [selectedDay, setSelectedDay] = useState<1 | 2 | 3>(1);
  const [sessionFilter, setSessionFilter] = useState<ScheduleSession | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [schedules, setSchedules] = useState<CompetitionSchedule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const loadTimetable = () => {
    setIsLoading(true);
    startTransition(async () => {
      const res = await getSchedulesAction({
        event_day: selectedDay,
        session: sessionFilter,
        query: searchQuery,
      });

      if (res.success && res.schedules) {
        // Sort strictly chronologically
        const sorted = [...res.schedules].sort((a, b) => {
          const [ah, am] = a.start_time.split(":").map(Number);
          const [bh, bm] = b.start_time.split(":").map(Number);
          return ah * 60 + am - (bh * 60 + bm);
        });
        setSchedules(sorted);
      } else {
        toast.error("Failed to load timetable.");
      }
      setIsLoading(false);
    });
  };

  useEffect(() => {
    loadTimetable();
  }, [selectedDay, sessionFilter]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    if (!schedules.length) {
      toast.error("No schedule data to export.");
      return;
    }

    const headers = [
      "Time Interval",
      "Day",
      "Session",
      "Competition Code",
      "Competition Name (EN)",
      "Competition Name (TE)",
      "Participation Format",
      "Venue Code",
      "Venue Name",
      "Venue Location",
      "Cutoff Time (T-10m)",
      "Status",
    ];

    const rows = schedules.map((s) => [
      `"${s.start_time} - ${s.end_time}"`,
      `Day ${s.event_day}`,
      s.session,
      s.competition_code,
      `"${s.competition_name_english.replace(/"/g, '""')}"`,
      `"${s.competition_name_telugu.replace(/"/g, '""')}"`,
      s.participation_format,
      s.venue_code,
      `"${s.venue_name.replace(/"/g, '""')}"`,
      `"${(s.venue_location || "").replace(/"/g, '""')}"`,
      s.registration_cutoff_time,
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
      `BSU2026_Day_${selectedDay}_Timetable_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Day ${selectedDay} timetable exported to CSV.`);
  };

  const dayDates = {
    1: { label: "Day 1 — 17 December 2026", weekday: "Thursday", theme: "భక్తి సంగీతం మరియు ప్రాచీన సాహిత్యం" },
    2: { label: "Day 2 — 18 December 2026", weekday: "Friday", theme: "శాస్త్రీయ నృత్యం మరియు జానపద కళలు" },
    3: { label: "Day 3 — 19 December 2026", weekday: "Saturday", theme: "సంస్కృత వైభవం, మేధస్సు మరియు యువజన ప్రేరణ" },
  };

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8E4] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#426C5B] mb-1">
            <span className="inline-block w-2 h-2 rounded-full bg-[#426C5B]"></span>
            Phase 8 • Day-Wise Event Timetable
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2923]">
            Day-Wise Event Timetable
          </h1>
          <p className="text-sm text-[#52635B] mt-0.5">
            రోజువారీ సమయ పట్టిక — Chronological schedule of all competitions, assigned venues, and reporting intervals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2] transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-[#52635B]" />
            Print Timetable
          </button>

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
            Schedule Competition
          </Link>
        </div>
      </div>

      {/* Day Selector Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((d) => {
          const info = dayDates[d as 1 | 2 | 3];
          const isSelected = selectedDay === d;
          return (
            <button
              key={d}
              onClick={() => setSelectedDay(d as 1 | 2 | 3)}
              className={`p-4 rounded-xl border text-left transition-all relative ${
                isSelected
                  ? "bg-[#426C5B] text-white border-[#426C5B] shadow-md ring-2 ring-[#426C5B]/20"
                  : "bg-white text-[#1F2923] border-[#E2E8E4] hover:border-[#829B91] hover:bg-[#FAFCFB]"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded ${
                    isSelected ? "bg-white/20 text-white" : "bg-[#F0F4F2] text-[#426C5B]"
                  }`}
                >
                  Day {d} • {info.weekday}
                </span>
                <span className="text-[11px] opacity-80">17–19 Dec 2026</span>
              </div>
              <div className="font-semibold text-sm mt-1">{info.label}</div>
              <div
                className={`text-[11px] mt-1 line-clamp-1 ${
                  isSelected ? "text-emerald-100" : "text-[#52635B]"
                }`}
              >
                {info.theme}
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-[#E2E8E4] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search competition, code or venue..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
            />
          </div>

          {/* Session filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-[#52635B]">Session:</span>
            <select
              value={sessionFilter}
              onChange={(e) => setSessionFilter(e.target.value as any)}
              className="px-2.5 py-1.5 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
            >
              <option value="ALL">All Day (All Sessions)</option>
              <option value="MORNING">Morning (08:30 - 12:30)</option>
              <option value="AFTERNOON">Afternoon (13:00 - 16:30)</option>
              <option value="EVENING">Evening (17:00 - 20:30)</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-[#52635B]">
          Scheduled Competitions on Day {selectedDay}:{" "}
          <strong className="text-[#1F2923]">{schedules.length}</strong>
        </div>
      </div>

      {/* Chronological Timetable Cards */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="py-16 text-center bg-white rounded-xl border border-[#E2E8E4]">
            <Clock className="w-8 h-8 animate-spin text-[#426C5B] mx-auto mb-2" />
            <p className="text-sm font-medium text-[#1F2923]">Loading Day {selectedDay} timetable...</p>
          </div>
        ) : schedules.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-xl border border-[#E2E8E4]">
            <CalendarDays className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-[#1F2923]">No scheduled competitions found</p>
            <p className="text-xs text-[#52635B] mt-1">
              Click "+ Schedule Competition" to allocate a venue and time slot for Day {selectedDay}.
            </p>
          </div>
        ) : (
          schedules.map((s) => (
            <div
              key={s.id}
              className="p-4 bg-white rounded-xl border border-[#E2E8E4] hover:border-[#829B91] transition-all shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              {/* Left Column: Timing & Session */}
              <div className="flex items-start gap-4 md:w-56 shrink-0">
                <div className="w-10 h-10 rounded-xl bg-[#F0F4F2] text-[#426C5B] flex items-center justify-center font-mono font-bold text-xs shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold font-mono text-[#1F2923]">
                    {s.start_time} - {s.end_time}
                  </div>
                  <div className="text-[11px] text-[#52635B] mt-0.5">
                    {s.session} • {s.expected_duration_minutes} mins
                  </div>
                  <div className="text-[10px] text-rose-700 font-mono mt-0.5">
                    Cutoff: {s.registration_cutoff_time}
                  </div>
                </div>
              </div>

              {/* Middle Column: Competition & Format */}
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                    {s.competition_code}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                    {s.participation_format}
                  </span>
                  <span className="font-mono text-[10px] text-gray-400">{s.schedule_code}</span>
                </div>
                <h3 className="text-base font-bold text-[#1F2923]">
                  {s.competition_name_english}
                </h3>
                <p className="text-xs text-[#52635B]">{s.competition_name_telugu}</p>
              </div>

              {/* Venue Column */}
              <div className="md:w-56 shrink-0 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1F2923]">
                  <MapPin className="w-3.5 h-3.5 text-[#426C5B]" />
                  <span>{s.venue_name}</span>
                </div>
                <div className="text-[11px] text-[#52635B] pl-5">
                  {s.venue_code} • {s.venue_location || "Campus Grounds"}
                </div>
                <div className="text-[11px] text-[#52635B] pl-5">
                  Type: {s.venue_type}
                </div>
              </div>

              {/* Right: Actions */}
              <div className="flex items-center justify-end gap-2 shrink-0">
                <Link
                  href={`/event/schedules/${s.id}`}
                  className="px-3 py-1.5 bg-[#F0F4F2] text-[#426C5B] hover:bg-[#E2E8E4] rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1"
                >
                  Slot Console
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
