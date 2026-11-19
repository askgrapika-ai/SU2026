"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Calendar,
  CalendarDays,
  Clock,
  ArrowLeft,
  Trophy,
  MapPin,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getEventDaysAction, getSchedulesAction } from "@/lib/schedules/actions";
import { EventDayConfig, CompetitionSchedule } from "@/types/schedule";

export default function EventDaysManagementPage() {
  const [days, setDays] = useState<EventDayConfig[]>([]);
  const [schedules, setSchedules] = useState<CompetitionSchedule[]>([]);

  useEffect(() => {
    Promise.all([getEventDaysAction(), getSchedulesAction({ limit: 100 })]).then(
      ([daysRes, schedRes]) => {
        if (daysRes.success && daysRes.days) {
          setDays(daysRes.days);
        }
        if (schedRes.success && schedRes.schedules) {
          setSchedules(schedRes.schedules);
        }
      }
    );
  }, []);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href="/event"
              className="text-xs text-ink-secondary hover:text-[#426C5B] flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="h-3 w-3" />
              Event Management
            </Link>
            <span className="text-ink-secondary text-xs">•</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-soft-green text-[#426C5B] border border-[#829B91]/30">
              3 Official Festival Days
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
            <Calendar className="h-6 w-6 text-[#426C5B]" />
            Event Days Management
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Configure the 3 festival day tracks, daily operational windows, gate timings, and thematic orientations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/event/schedules">
            <Button size="sm" className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-9 shadow-xs">
              <Clock className="mr-1.5 h-3.5 w-3.5" />
              Master Scheduling Matrix
            </Button>
          </Link>
        </div>
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {days.map((day) => {
          const daySlots = schedules.filter((s) => s.event_day === day.day_number);

          return (
            <div
              key={day.id}
              className="bg-white rounded-xl border border-border p-6 shadow-xs flex flex-col justify-between space-y-6 hover:border-[#829B91] transition-all"
            >
              <div className="space-y-4">
                {/* Header row */}
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      day.day_number === 1
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : day.day_number === 2
                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    }`}
                  >
                    {day.day_label} ({day.day_of_week})
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Active Track
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-ink-primary">
                    {day.theme_english}
                  </h3>
                  <div className="text-sm font-semibold text-[#426C5B] font-sans mt-0.5">
                    {day.theme_telugu}
                  </div>
                  <div className="text-xs text-ink-secondary mt-1 font-mono">
                    {day.formatted_date}
                  </div>
                </div>

                <p className="text-xs text-ink-secondary leading-relaxed">
                  {day.notes}
                </p>

                {/* Timings card */}
                <div className="bg-[#F8FAF9] p-3.5 rounded-lg border border-border space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-ink-secondary">Gates Open:</span>
                    <span className="font-mono font-semibold text-ink-primary">
                      {day.gates_open_time} AM
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ink-secondary">Competition Window:</span>
                    <span className="font-mono font-semibold text-ink-primary">
                      {day.start_time} AM – {day.end_time} PM
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-border">
                    <span className="text-ink-secondary">Scheduled Slots:</span>
                    <span className="font-semibold text-[#426C5B]">
                      {daySlots.length} Stage Slots
                    </span>
                  </div>
                </div>

                {/* Competitions in this day */}
                <div>
                  <div className="text-[11px] font-bold text-ink-secondary uppercase tracking-wider mb-2">
                    Competitions in Day {day.day_number} ({daySlots.length}):
                  </div>
                  <div className="space-y-1.5">
                    {daySlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="p-2 rounded border border-border bg-white text-xs flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-ink-primary">
                            {slot.competition_code}: {slot.competition_name_english}
                          </div>
                          <div className="text-[10px] text-ink-secondary">
                            {slot.venue_name}
                          </div>
                        </div>
                        <div className="text-[10px] font-mono text-[#426C5B] font-semibold text-right">
                          {slot.start_time} – {slot.end_time}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action footer */}
              <div className="pt-4 border-t border-border flex items-center justify-between">
                <Link
                  href={`/event/schedules?day=${day.day_number}`}
                  className="text-xs text-[#426C5B] font-semibold hover:underline flex items-center gap-1"
                >
                  Day {day.day_number} Timeline Matrix
                  <ChevronRight className="h-3 w-3" />
                </Link>
                <Link
                  href={`/competitions/day-${day.day_number}`}
                  className="text-xs text-ink-secondary hover:text-ink-primary"
                >
                  View Catalog
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
