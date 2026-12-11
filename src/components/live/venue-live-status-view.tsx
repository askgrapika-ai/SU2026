"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { VenueLiveStatus } from "@/types/live";
import { LiveStatusBadge } from "./live-status-badge";
import { getVenueLiveStatusesAction } from "@/lib/live/actions";
import {
  MapPin,
  Radio,
  Calendar,
  Clock,
  Users,
  Flame,
  ArrowRight,
  ShieldCheck,
  Building,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface VenueLiveStatusViewProps {
  initialVenues: VenueLiveStatus[];
}

export function VenueLiveStatusView({ initialVenues }: VenueLiveStatusViewProps) {
  const [selectedDay, setSelectedDay] = useState<1 | 2 | 3>(1);
  const [venuesForDay, setVenuesForDay] = useState<VenueLiveStatus[]>(initialVenues);
  const [isPending, startTransition] = useTransition();

  const handleDayChange = (day: 1 | 2 | 3) => {
    setSelectedDay(day);
    startTransition(async () => {
      try {
        const updated = await getVenueLiveStatusesAction(day);
        setVenuesForDay(updated);
      } catch (err) {
        console.error("Failed to fetch venue statuses for day:", day, err);
      }
    });
  };

  const activeVenuesCount = venuesForDay.filter(
    (v) => v.current_status === "LIVE" || v.current_status === "PAUSED"
  ).length;

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-blue-100 text-blue-700 rounded-lg">
              <MapPin className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Venue-Wise Live Status
              </h1>
              <p className="text-sm text-slate-500">
                Live monitoring across all custom venues from Phase 7. Real-time stage occupancy, active sessions, and upcoming contests.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/live">
            <Button variant="outline" className="border-slate-300 text-xs gap-1.5">
              <Radio className="h-3.5 w-3.5 text-rose-600" />
              Live Dashboard
            </Button>
          </Link>
          <Link href="/live/control">
            <Button variant="default" className="bg-[#829B91] hover:bg-[#6f857d] text-white text-xs gap-1.5 shadow-sm">
              <Flame className="h-3.5 w-3.5" />
              Stage Control
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. Event Day Switcher & Venue Summary Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => handleDayChange(1)}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-all ${
              selectedDay === 1 ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Day 1: Spiritual &amp; Literature (17 Dec)
          </button>
          <button
            onClick={() => handleDayChange(2)}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-all ${
              selectedDay === 2 ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Day 2: Music &amp; Performing Arts (18 Dec)
          </button>
          <button
            onClick={() => handleDayChange(3)}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-all ${
              selectedDay === 3 ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Day 3: Tradition &amp; Finale (19 Dec)
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-ping" />
            <span className="text-slate-900 font-bold">{activeVenuesCount} Stages Live</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Building className="h-4 w-4 text-slate-400" />
            <span>{venuesForDay.length} Active Venues</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleDayChange(selectedDay)}
            disabled={isPending}
            className="h-7 px-2.5 text-xs gap-1"
          >
            <RefreshCw className={`h-3 w-3 ${isPending ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* 3. Venue Live Status Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {venuesForDay.map((venue) => {
          const isLive = venue.current_status === "LIVE";
          const isPaused = venue.current_status === "PAUSED";

          return (
            <Card
              key={venue.venue_id}
              className={`bg-white shadow-sm transition-all overflow-hidden border ${
                isLive
                  ? "border-rose-400 ring-2 ring-rose-200"
                  : isPaused
                  ? "border-amber-300 ring-1 ring-amber-100"
                  : "border-slate-200"
              }`}
            >
              {/* Venue Header */}
              <div
                className={`p-4 border-b flex items-start justify-between ${
                  isLive
                    ? "bg-rose-50/70 border-rose-200"
                    : isPaused
                    ? "bg-amber-50/70 border-amber-200"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className={`h-4 w-4 ${isLive ? "text-rose-600" : "text-slate-500"}`} />
                    <h3 className="text-sm font-bold text-slate-900">{venue.venue_name}</h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 mt-0.5 block">
                    {venue.venue_code} • {venue.venue_type}
                    {venue.capacity ? ` • Capacity: ${venue.capacity}` : ""}
                  </span>
                </div>
                <LiveStatusBadge status={venue.current_status} />
              </div>

              {/* Venue Body */}
              <CardContent className="p-4 space-y-3.5">
                {/* Current Competition */}
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                    Current Competition
                  </span>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span
                      className={`text-xs font-semibold block ${
                        venue.current_competition_name === "NO ACTIVE COMPETITION"
                          ? "text-slate-400 italic"
                          : "text-slate-900"
                      }`}
                    >
                      {venue.current_competition_name}
                    </span>
                    {venue.duration_formatted && (
                      <span className="text-[11px] font-mono text-rose-600 font-medium block mt-0.5">
                        Duration: {venue.duration_formatted}
                      </span>
                    )}
                  </div>
                </div>

                {/* Next Competition */}
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                    Next Competition
                  </span>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span
                      className={`text-xs font-medium block ${
                        venue.next_competition_name === "NO UPCOMING COMPETITION"
                          ? "text-slate-400 italic"
                          : "text-slate-800"
                      }`}
                    >
                      {venue.next_competition_name}
                    </span>
                    {venue.next_start_time && (
                      <span className="text-[11px] font-mono text-indigo-600 font-semibold block mt-0.5">
                        Scheduled Start: {venue.next_start_time}
                      </span>
                    )}
                  </div>
                </div>

                {/* Venue Activity Description */}
                <div className="pt-2 border-t text-xs flex items-center justify-between text-slate-600">
                  <span className="italic truncate pr-2">{venue.venue_activity}</span>
                  <span className="text-[11px] font-mono font-medium text-slate-500 shrink-0">
                    {venue.completed_sessions_today}/{venue.total_sessions_today} Done
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 4. Complete Venue-wise Status Matrix (Zero Horizontal Scroll) */}
      <Card className="border-slate-200 shadow-sm overflow-hidden bg-white mt-4">
        <CardHeader className="bg-slate-50 border-b border-slate-200 py-3 px-4">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Comprehensive Venue Status Matrix (Day {selectedDay})
          </CardTitle>
        </CardHeader>

        {/* Mobile Cards */}
        <div className="lg:hidden divide-y divide-slate-100">
          {venuesForDay.map((v) => (
            <div key={v.venue_id} className="p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900">{v.venue_name}</span>
                <LiveStatusBadge status={v.current_status} />
              </div>
              <div className="text-slate-700">
                <strong>Current:</strong> {v.current_competition_name}
              </div>
              <div className="text-slate-600">
                <strong>Next:</strong> {v.next_competition_name}{" "}
                <span className="font-mono text-indigo-700">
                  ({v.next_start_time || "--:--"})
                </span>
              </div>
              <div className="text-slate-500 italic">{v.venue_activity}</div>
            </div>
          ))}
        </div>

        {/* Desktop Fixed-Width Table */}
        <div className="hidden lg:block">
          <table className="w-full table-fixed text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3 w-[18%]">Venue Name</th>
                <th className="py-3 px-3 w-[22%]">Current Competition</th>
                <th className="py-3 px-3 w-[14%]">Status</th>
                <th className="py-3 px-3 w-[22%]">Next Competition</th>
                <th className="py-3 px-3 w-[24%]">Venue Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {venuesForDay.map((v) => (
                <tr key={v.venue_id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-3 font-semibold text-slate-900 break-words">
                    <div>{v.venue_name}</div>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded bg-slate-100 border text-[10px] text-slate-700">
                      Day {v.event_day}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-800 break-words">
                    {v.current_competition_name}
                  </td>
                  <td className="py-3 px-3">
                    <LiveStatusBadge status={v.current_status} />
                  </td>
                  <td className="py-3 px-3 text-slate-700 break-words">
                    <div>{v.next_competition_name}</div>
                    <div className="text-[11px] font-mono text-indigo-700">
                      {v.next_start_time || "--:--"}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-600 italic break-words">
                    {v.venue_activity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
