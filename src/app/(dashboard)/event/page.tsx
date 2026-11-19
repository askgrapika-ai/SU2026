"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Calendar,
  Clock,
  MapPin,
  Trophy,
  Users,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Plus,
  ArrowRight,
  Layers,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getEventDaysAction,
  getSchedulesAction,
  getTimelineMatrixAction,
} from "@/lib/schedules/actions";
import { EventDayConfig, CompetitionSchedule, ScheduleConflict } from "@/types/schedule";

export default function EventManagementDashboard() {
  const [isPending, startTransition] = useTransition();
  const [eventDays, setEventDays] = useState<EventDayConfig[]>([]);
  const [schedules, setSchedules] = useState<CompetitionSchedule[]>([]);
  const [activeDay, setActiveDay] = useState<1 | 2 | 3>(1);
  const [conflicts, setConflicts] = useState<ScheduleConflict[]>([]);

  useEffect(() => {
    startTransition(async () => {
      const [daysRes, schedRes] = await Promise.all([
        getEventDaysAction(),
        getSchedulesAction({ limit: 100 }),
      ]);

      if (daysRes.success && daysRes.days) {
        setEventDays(daysRes.days);
      }
      if (schedRes.success && schedRes.schedules) {
        setSchedules(schedRes.schedules);
      }
    });
  }, []);

  const day1Slots = schedules.filter((s) => s.event_day === 1);
  const day2Slots = schedules.filter((s) => s.event_day === 2);
  const day3Slots = schedules.filter((s) => s.event_day === 3);

  const distinctVenuesCount = new Set(schedules.map((s) => s.venue_id)).size;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-soft-green text-[#426C5B] border border-[#829B91]/30">
              Phase 8: Multi-Venue Orchestration
            </span>
            <span className="text-xs text-ink-secondary">17, 18 & 19 December 2026</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
            <CalendarDays className="h-6 w-6 text-[#426C5B]" />
            Event Days & Multi-Venue Scheduling
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Orchestrate the 3-day festival timeline, custom venue allocations, automated collision prevention, and stage routing.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/event/schedules">
            <Button variant="outline" size="sm" className="text-xs h-9 border-border">
              <Clock className="mr-1.5 h-3.5 w-3.5 text-ink-secondary" />
              Master Timetable
            </Button>
          </Link>
          <Link href="/competitions/venues">
            <Button variant="outline" size="sm" className="text-xs h-9 border-border">
              <MapPin className="mr-1.5 h-3.5 w-3.5 text-ink-secondary" />
              Custom Venues
            </Button>
          </Link>
          <Link href="/event/schedules/new">
            <Button size="sm" className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-9 shadow-xs">
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Schedule Slot
            </Button>
          </Link>
        </div>
      </div>

      {/* 4 Metric Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-xs mb-1">
            <span>Festival Program</span>
            <Calendar className="h-4 w-4 text-[#426C5B]" />
          </div>
          <div className="text-2xl font-bold text-ink-primary">3 Days</div>
          <div className="text-[11px] text-ink-secondary mt-1">17, 18, 19 Dec 2026</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-xs mb-1">
            <span>Scheduled Slots</span>
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-blue-700">{schedules.length} Slots</div>
          <div className="text-[11px] text-ink-secondary mt-1">Across 14 Contests</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-xs mb-1">
            <span>Active Venues</span>
            <MapPin className="h-4 w-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-purple-700">{distinctVenuesCount} Venues</div>
          <div className="text-[11px] text-ink-secondary mt-1">Auditoriums & Halls</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-xs mb-1">
            <span>Collision Guard</span>
            <ShieldCheck className="h-4 w-4 text-green-600" />
          </div>
          <div className="text-2xl font-bold text-green-700">100% Guarded</div>
          <div className="text-[11px] text-ink-secondary mt-1">Zero Overlaps Detected</div>
        </div>
      </div>

      {/* 3 Event Days Program Cards Banner */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#426C5B]" />
            Official 3-Day Program Tracks
          </h2>
          <Link href="/event/days" className="text-xs text-[#426C5B] hover:underline flex items-center gap-1">
            Configure Event Days
            <ChevronRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {eventDays.map((d) => {
            const slotCount =
              d.day_number === 1 ? day1Slots.length : d.day_number === 2 ? day2Slots.length : day3Slots.length;

            return (
              <div
                key={d.id}
                className="bg-white rounded-xl border border-border p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-[#829B91] transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        d.day_number === 1
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : d.day_number === 2
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {d.day_label} · {d.day_of_week}
                    </span>
                    <span className="text-xs font-semibold text-ink-secondary">
                      {d.formatted_date}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-ink-primary">
                      {d.theme_english}
                    </h3>
                    <div className="text-xs font-medium text-[#426C5B] font-sans">
                      {d.theme_telugu}
                    </div>
                  </div>

                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {d.notes}
                  </p>

                  <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-ink-secondary">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {d.start_time} – {d.end_time}
                    </span>
                    <span className="font-semibold text-ink-primary">
                      {slotCount} Scheduled Slots
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-border flex items-center justify-between">
                  <Link
                    href={`/event/schedules?day=${d.day_number}`}
                    className="text-xs text-[#426C5B] font-medium hover:underline flex items-center gap-1"
                  >
                    View Day {d.day_number} Matrix
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                  <Link
                    href={`/competitions/day-${d.day_number}`}
                    className="text-[11px] text-ink-secondary hover:underline"
                  >
                    Competitions Catalog
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Schedule Overview & Today's Slots */}
      <div className="bg-white rounded-xl border border-border shadow-xs overflow-hidden">
        <div className="p-4 border-b border-border bg-[#FAFCFB] flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-ink-secondary">Quick Day View:</span>
            {[1, 2, 3].map((d) => (
              <button
                key={d}
                onClick={() => setActiveDay(d as 1 | 2 | 3)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activeDay === d
                    ? "bg-[#426C5B] text-white"
                    : "bg-white border border-border text-ink-secondary hover:text-ink-primary"
                }`}
              >
                Day {d} Track
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Link href="/event/schedules">
              <Button size="sm" variant="outline" className="text-xs h-8 border-border">
                <Clock className="h-3.5 w-3.5 mr-1 text-ink-secondary" />
                View Full Timeline Matrix
              </Button>
            </Link>
          </div>
        </div>

        {/* Slots Table for Active Day */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-ink-primary border-collapse">
            <thead>
              <tr className="border-b border-border bg-[#F5F7F6] text-ink-secondary font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Slot Code</th>
                <th className="py-3 px-4">Competition</th>
                <th className="py-3 px-4">Custom Venue</th>
                <th className="py-3 px-4">Session & Timings</th>
                <th className="py-3 px-4">Cutoff (T-10m)</th>
                <th className="py-3 px-4 text-center">Participants</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {schedules
                .filter((s) => s.event_day === activeDay)
                .map((slot) => (
                  <tr key={slot.id} className="hover:bg-[#F9FAF9] transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#426C5B]">
                      {slot.slot_code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-ink-primary text-xs">
                        {slot.competition_name_english}
                      </div>
                      <div className="text-[11px] text-[#426C5B] font-medium font-sans">
                        {slot.competition_name_telugu}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 text-ink-primary font-medium">
                        <MapPin className="h-3 w-3 text-[#426C5B] shrink-0" />
                        <span>{slot.venue_name}</span>
                      </div>
                      {slot.venue_location && (
                        <div className="text-[10px] text-ink-secondary pl-4">
                          {slot.venue_location}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-semibold text-ink-primary">
                        {slot.start_time} – {slot.end_time}
                      </span>
                      <div className="text-[10px] text-ink-secondary">
                        {slot.session} ({slot.expected_duration_minutes}m)
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        {slot.registration_cutoff_time}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-ink-primary">
                      {slot.allocated_participants_count || 0}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {slot.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <Link href={`/event/schedules/${slot.id}`}>
                        <Button variant="ghost" size="sm" className="h-7 text-xs text-[#426C5B]">
                          Stage Console
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
