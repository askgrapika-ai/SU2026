"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  MapPin,
  CalendarDays,
  Clock,
  Printer,
  Download,
  Users,
  ChevronRight,
  Search,
  Filter,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
} from "lucide-react";
import { CompetitionSchedule, ScheduleSession } from "@/types/schedule";
import { Venue } from "@/types/competition";
import { getVenuesAction } from "@/lib/competitions/actions";
import { getSchedulesAction } from "@/lib/schedules/actions";
import { toast } from "@/lib/toast";

export default function VenueWiseSchedulePage() {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState<string>("");
  const [selectedDay, setSelectedDay] = useState<1 | 2 | 3 | "ALL">("ALL");
  const [schedules, setSchedules] = useState<CompetitionSchedule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  // Load active venues
  useEffect(() => {
    async function fetchVenues() {
      const res = await getVenuesAction({ venue_status: "ACTIVE" });
      if (res.success && res.venues && res.venues.length > 0) {
        setVenues(res.venues);
        setSelectedVenueId(res.venues[0].id);
      }
    }
    fetchVenues();
  }, []);

  // Load schedules for selected venue
  const loadVenueSchedules = () => {
    if (!selectedVenueId) return;
    setIsLoading(true);
    startTransition(async () => {
      const res = await getSchedulesAction({
        venue_id: selectedVenueId,
        event_day: selectedDay,
      });

      if (res.success && res.schedules) {
        // Sort by day then start time
        const sorted = [...res.schedules].sort((a, b) => {
          if (a.event_day !== b.event_day) return a.event_day - b.event_day;
          const [ah, am] = a.start_time.split(":").map(Number);
          const [bh, bm] = b.start_time.split(":").map(Number);
          return ah * 60 + am - (bh * 60 + bm);
        });
        setSchedules(sorted);
      } else {
        toast.error("Failed to load venue schedules.");
      }
      setIsLoading(false);
    });
  };

  useEffect(() => {
    loadVenueSchedules();
  }, [selectedVenueId, selectedDay]);

  const selectedVenue = venues.find((v) => v.id === selectedVenueId);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    if (!schedules.length || !selectedVenue) {
      toast.error("No venue schedules to export.");
      return;
    }

    const headers = [
      "Venue Code",
      "Venue Name",
      "Day",
      "Time Interval",
      "Competition Code",
      "Competition Name (EN)",
      "Competition Name (TE)",
      "Format",
      "Participants",
      "Status",
    ];

    const rows = schedules.map((s) => [
      s.venue_code,
      `"${s.venue_name.replace(/"/g, '""')}"`,
      `Day ${s.event_day}`,
      `"${s.start_time} - ${s.end_time}"`,
      s.competition_code,
      `"${s.competition_name_english.replace(/"/g, '""')}"`,
      `"${s.competition_name_telugu.replace(/"/g, '""')}"`,
      s.participation_format,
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
      `BSU2026_${selectedVenue.venue_code}_Schedule_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Venue schedule exported to CSV.");
  };

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8E4] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#426C5B] mb-1">
            <span className="inline-block w-2 h-2 rounded-full bg-[#426C5B]"></span>
            Phase 8 • Venue-Wise Scheduling Console
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2923]">
            Venue-Wise Event Schedule
          </h1>
          <p className="text-sm text-[#52635B] mt-0.5">
            వేదికల వారీగా సమయ పట్టిక — Dedicated chronological schedule and stage roster per custom venue
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2] transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-[#52635B]" />
            Print Venue Schedule
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2] transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#52635B]" />
            Export CSV
          </button>

          <Link
            href="/event/schedules"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#F0F4F2] text-[#426C5B] rounded-xl text-xs font-medium hover:bg-[#E2E8E4] transition-colors"
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Master Timetable
          </Link>
        </div>
      </div>

      {/* Venue Selector Cards */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-[#1F2923] uppercase tracking-wider">
          Select Custom Venue
        </label>
        {venues.length === 0 ? (
          <div className="p-6 bg-white rounded-xl border border-dashed border-[#E2E8E4] text-center">
            <MapPin className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#1F2923]">
              No active venues available. Please create a venue in Venue Management.
            </p>
            <Link
              href="/competitions/venues/new"
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-[#426C5B] text-white rounded-xl text-xs font-semibold"
            >
              Go to Venue Management
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {venues.map((v) => {
              const isSelected = selectedVenueId === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setSelectedVenueId(v.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    isSelected
                      ? "bg-[#426C5B] text-white border-[#426C5B] shadow-sm ring-2 ring-[#426C5B]/20"
                      : "bg-white text-[#1F2923] border-[#E2E8E4] hover:border-[#829B91] hover:bg-[#FAFCFB]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        isSelected ? "bg-white/20 text-white" : "bg-[#F0F4F2] text-[#426C5B]"
                      }`}
                    >
                      {v.venue_code}
                    </span>
                    <span className="text-[11px] opacity-80">{v.venue_type}</span>
                  </div>
                  <div className="font-bold text-sm truncate">{v.venue_name}</div>
                  <div
                    className={`text-[11px] mt-0.5 truncate ${
                      isSelected ? "text-emerald-100" : "text-[#52635B]"
                    }`}
                  >
                    {v.venue_location || "Campus Grounds"}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Day Selector Tabs */}
      <div className="bg-white border border-[#E2E8E4] rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#52635B]">Filter Event Day:</span>
          {[
            { id: "ALL", label: "All 3 Days" },
            { id: 1, label: "Day 1 (17 Dec)" },
            { id: 2, label: "Day 2 (18 Dec)" },
            { id: 3, label: "Day 3 (19 Dec)" },
          ].map((d) => (
            <button
              key={String(d.id)}
              onClick={() => setSelectedDay(d.id as any)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                selectedDay === d.id
                  ? "bg-[#426C5B] text-white"
                  : "bg-[#F0F4F2] text-[#52635B] hover:text-[#1F2923]"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-[#52635B]">
          Scheduled Sessions in <strong>{selectedVenue?.venue_name || "Venue"}</strong>:{" "}
          <strong className="text-[#1F2923]">{schedules.length}</strong>
        </div>
      </div>

      {/* Schedule Table for this Venue */}
      <div className="bg-white rounded-xl border border-[#E2E8E4] overflow-hidden shadow-xs">
        <div className="p-4 border-b border-[#E2E8E4] bg-[#FAFCFB] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#426C5B]" />
            <h2 className="text-sm font-bold text-[#1F2923]">
              Chronological Timetable — {selectedVenue?.venue_name || "Venue"}
            </h2>
          </div>
          <span className="text-xs font-mono text-[#52635B]">
            {selectedVenue?.venue_code} • {selectedVenue?.venue_type}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F0F4F2] text-[#1F2923] font-semibold border-b border-[#E2E8E4]">
              <tr>
                <th className="py-3 px-4">Day & Date</th>
                <th className="py-3 px-3">Time Interval</th>
                <th className="py-3 px-4">Competition</th>
                <th className="py-3 px-3">Session</th>
                <th className="py-3 px-3">Format</th>
                <th className="py-3 px-3">Allocated Participants</th>
                <th className="py-3 px-3">Cutoff (T-10m)</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F4F2] text-[#1F2923]">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[#52635B]">
                    <Clock className="w-6 h-6 animate-spin text-[#426C5B] mx-auto mb-2" />
                    Loading venue schedule...
                  </td>
                </tr>
              ) : schedules.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[#52635B]">
                    No competitions scheduled in this venue for the selected day filter.
                  </td>
                </tr>
              ) : (
                schedules.map((s) => (
                  <tr key={s.id} className="hover:bg-[#FAFCFB] transition-colors">
                    <td className="py-3 px-4 font-semibold text-[#1F2923]">
                      Day {s.event_day}
                      <span className="block text-[11px] text-[#52635B] font-normal">
                        {s.event_date}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-[#426C5B]">
                      {s.start_time} - {s.end_time}
                      <span className="block text-[10px] text-gray-500 font-normal">
                        {s.expected_duration_minutes}m duration
                      </span>
                    </td>
                    <td className="py-3 px-4 max-w-[240px]">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[10px] font-mono px-1 rounded bg-amber-50 text-amber-800 border border-amber-200">
                          {s.competition_code}
                        </span>
                        <span className="text-[10px] text-gray-400">{s.schedule_code}</span>
                      </div>
                      <div className="font-semibold text-[#1F2923] truncate">
                        {s.competition_name_english}
                      </div>
                      <div className="text-[11px] text-[#52635B] truncate">
                        {s.competition_name_telugu}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[#52635B]">{s.session}</td>
                    <td className="py-3 px-3">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                        {s.participation_format}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1F2923]">
                        <Users className="w-3.5 h-3.5 text-[#829B91]" />
                        {s.allocated_participants_count || 0}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-rose-700 font-semibold">
                      {s.registration_cutoff_time}
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-medium">
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/event/schedules/${s.id}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#426C5B] hover:text-[#35584A]"
                      >
                        Manage Slot
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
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
