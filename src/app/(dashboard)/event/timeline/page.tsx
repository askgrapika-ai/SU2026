"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  LayoutGrid,
  Clock,
  MapPin,
  CalendarDays,
  Plus,
  Users,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { TimelineMatrixData } from "@/types/schedule";
import { getTimelineMatrixAction } from "@/lib/schedules/actions";
import { toast } from "@/lib/toast";

export default function TimelineMatrixPage() {
  const [selectedDay, setSelectedDay] = useState<1 | 2 | 3>(1);
  const [matrix, setMatrix] = useState<TimelineMatrixData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const loadMatrix = () => {
    setIsLoading(true);
    startTransition(async () => {
      const res = await getTimelineMatrixAction(selectedDay);
      if (res.success && res.matrix) {
        setMatrix(res.matrix);
      } else {
        toast.error("Failed to load timeline matrix.");
      }
      setIsLoading(false);
    });
  };

  useEffect(() => {
    loadMatrix();
  }, [selectedDay]);

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8E4] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#426C5B] mb-1">
            <span className="inline-block w-2 h-2 rounded-full bg-[#426C5B]"></span>
            Phase 8 • Multi-Venue Timeline Matrix
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2923]">
            Festival Timeline Matrix Grid
          </h1>
          <p className="text-sm text-[#52635B] mt-0.5">
            సమయ మాత్రిక — 2D chronological grid of custom physical venues vs competition time allocations
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/event/schedules"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2] transition-colors"
          >
            All Schedules Table
          </Link>

          <Link
            href="/event/schedules/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#426C5B] text-white rounded-xl text-xs font-semibold shadow hover:bg-[#35584A] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Schedule Competition Slot
          </Link>
        </div>
      </div>

      {/* Day Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E2E8E4] rounded-xl p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#52635B] mr-2">Select Festival Day:</span>
          {[
            { id: 1, label: "Day 1 (17 Dec 2026)", sub: "భక్తి & ప్రాచీన సాహిత్యం" },
            { id: 2, label: "Day 2 (18 Dec 2026)", sub: "శాస్త్రీయ నృత్యం & జానపద కళలు" },
            { id: 3, label: "Day 3 (19 Dec 2026)", sub: "సంస్కృతం & యువజన ప్రేరణ" },
          ].map((d) => (
            <button
              key={d.id}
              onClick={() => setSelectedDay(d.id as 1 | 2 | 3)}
              className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${
                selectedDay === d.id
                  ? "bg-[#426C5B] text-white shadow-xs font-semibold"
                  : "bg-[#F0F4F2] text-[#52635B] hover:bg-[#E2E8E4] hover:text-[#1F2923]"
              }`}
            >
              <div>{d.label}</div>
              <div className="text-[10px] opacity-80">{d.sub}</div>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Zero Venue Collisions
          </span>
          <button
            onClick={loadMatrix}
            className="p-1.5 rounded-lg border border-[#E2E8E4] bg-white text-[#52635B] hover:bg-[#F0F4F2]"
            title="Refresh Timeline"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* 2D Venue Columns Matrix */}
      {isLoading ? (
        <div className="py-24 text-center bg-white rounded-xl border border-[#E2E8E4]">
          <Clock className="w-8 h-8 animate-spin text-[#426C5B] mx-auto mb-2" />
          <p className="text-sm font-medium text-[#1F2923]">Rendering Day {selectedDay} timeline matrix...</p>
        </div>
      ) : !matrix || matrix.venues.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-xl border border-[#E2E8E4]">
          <LayoutGrid className="w-10 h-10 text-gray-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-[#1F2923]">No venues found for timeline</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matrix.venues.map((col) => (
            <div
              key={col.venue.id}
              className="bg-white rounded-xl border border-[#E2E8E4] overflow-hidden shadow-xs flex flex-col"
            >
              {/* Venue Header */}
              <div className="p-4 bg-[#F0F4F2] border-b border-[#E2E8E4]">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-white text-[#426C5B] border border-[#E2E8E4]">
                    {col.venue.venue_code}
                  </span>
                  <span className="text-xs font-medium text-[#52635B]">
                    {col.slots.length} Competition{col.slots.length !== 1 ? "s" : ""}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#1F2923]">{col.venue.venue_name}</h3>
                <p className="text-[11px] text-[#52635B] flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 text-[#829B91]" />
                  {col.venue.venue_location || "Campus Grounds"} • {col.venue.venue_type}
                </p>
              </div>

              {/* Slot Cards in Venue */}
              <div className="p-4 space-y-3.5 flex-1">
                {col.slots.length === 0 ? (
                  <div className="py-12 text-center text-xs text-gray-400 border border-dashed border-[#E2E8E4] rounded-lg">
                    No competitions scheduled in this venue for Day {selectedDay}.
                  </div>
                ) : (
                  col.slots.map((s) => (
                    <div
                      key={s.id}
                      className="p-3.5 rounded-xl border border-[#E2E8E4] bg-[#FAFCFB] hover:border-[#829B91] hover:bg-white hover:shadow-xs transition-all space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-[#1F2923] flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#426C5B]" />
                          {s.start_time} - {s.end_time}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium border border-blue-200">
                          {s.status}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                            {s.competition_code}
                          </span>
                          <span className="text-[10px] text-gray-500 font-mono">
                            {s.schedule_code}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-[#1F2923]">
                          {s.competition_name_english}
                        </h4>
                        <p className="text-[11px] text-[#52635B]">{s.competition_name_telugu}</p>
                      </div>

                      <div className="pt-2 border-t border-[#F0F4F2] flex items-center justify-between text-[11px] text-[#52635B]">
                        <span className="text-rose-700 font-mono">
                          Cutoff: {s.registration_cutoff_time}
                        </span>
                        <Link
                          href={`/event/schedules/${s.id}`}
                          className="font-medium text-[#426C5B] hover:text-[#35584A] flex items-center gap-0.5"
                        >
                          Console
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
  );
}
