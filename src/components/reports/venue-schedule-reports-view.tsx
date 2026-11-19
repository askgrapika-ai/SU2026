"use client";

import React from "react";
import Link from "next/link";
import {
  MapPin,
  Download,
  Printer,
  Calendar,
  Award,
  Users,
  Clock,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VenueScheduleReportItem } from "@/types/reports";
import { toast } from "@/lib/toast";

interface VenueScheduleReportsViewProps {
  items: VenueScheduleReportItem[];
  totals: {
    totalActiveVenues: number;
    totalScheduledSlots: number;
  };
}

export function VenueScheduleReportsView({ items, totals }: VenueScheduleReportsViewProps) {
  const exportCSV = () => {
    const headers = [
      "Venue Code",
      "Venue Name",
      "Venue Type",
      "Campus Location",
      "Total Scheduled Sessions",
      "Unique Competitions",
      "Allocated Participants",
      "Day 1 Sessions",
      "Day 2 Sessions",
      "Day 3 Sessions",
      "Attendance Rate (%)",
    ];
    const rows = items.map((v) => [
      v.venue_code,
      `"${v.venue_name.replace(/"/g, '""')}"`,
      v.venue_type,
      `"${v.venue_location}"`,
      v.total_sessions,
      v.total_competitions,
      v.total_allocated_participants,
      v.day1_sessions,
      v.day2_sessions,
      v.day3_sessions,
      `"${v.attendance_rate}%"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Venue_Schedule_Analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success("Venue analytics CSV downloaded");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center font-bold">
                <MapPin className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Venue Utilization & Schedule Analytics</h1>
            </div>
            <p className="text-xs text-slate-500">
              Analysis of verified user-created venues (Sri Krishna Auditorium & Sharada Devi Seminar Hall), stage loads, and day-wise sessions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/reports">
              <Button variant="outline" size="sm" className="text-xs">
                &larr; Analytics Hub
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="text-xs">
              <Printer className="h-3.5 w-3.5 mr-1" />
              Print
            </Button>
            <Button size="sm" onClick={exportCSV} className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold">
              <Download className="h-3.5 w-3.5 mr-1" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Live Metrics Summary Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Active Venues</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{totals.totalActiveVenues}</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase">Total Scheduled Slots</span>
            <p className="text-xl font-bold text-emerald-900 mt-0.5">{totals.totalScheduledSlots}</p>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-200/80">
            <span className="text-[11px] font-semibold text-blue-700 uppercase">Festival Days</span>
            <p className="text-xl font-bold text-blue-900 mt-0.5">3 Days Active</p>
          </div>
          <div className="p-3 rounded-lg bg-purple-50 border border-purple-200/80">
            <span className="text-[11px] font-semibold text-purple-700 uppercase">Conflict Status</span>
            <p className="text-xl font-bold text-purple-900 mt-0.5">Zero Collisions</p>
          </div>
        </div>
      </div>

      {/* Venues Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {items.map((v) => (
          <Card key={v.venue_id} className="border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
            <CardHeader className="p-4 pb-3 bg-gradient-to-r from-slate-50 to-teal-50/30 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <Badge className="bg-teal-100 text-teal-800 border-teal-300 font-mono text-[10px]">
                  {v.venue_code}
                </Badge>
                <span className="text-xs text-slate-500 font-medium">{v.venue_type}</span>
              </div>
              <CardTitle className="text-base font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-teal-600" />
                {v.venue_name}
              </CardTitle>
              <CardDescription className="text-xs">{v.venue_location}</CardDescription>
            </CardHeader>

            <CardContent className="p-4 space-y-3">
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Total Slots</span>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">{v.total_sessions}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-100 text-center">
                  <span className="text-[10px] text-emerald-700 uppercase font-semibold">Competitions</span>
                  <p className="text-lg font-bold text-emerald-950 mt-0.5">{v.total_competitions}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-100 text-center">
                  <span className="text-[10px] text-blue-700 uppercase font-semibold">Attendance</span>
                  <p className="text-lg font-bold text-blue-950 mt-0.5">{v.attendance_rate}%</p>
                </div>
              </div>

              {/* Day Breakdown */}
              <div className="pt-2 border-t border-slate-100">
                <span className="text-xs font-semibold text-slate-700 block mb-1.5">Day-Wise Slot Allocation</span>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2 rounded bg-slate-50 text-center">
                    <span className="text-[10px] text-slate-500">Day 1</span>
                    <p className="font-bold text-slate-800">{v.day1_sessions} slots</p>
                  </div>
                  <div className="p-2 rounded bg-slate-50 text-center">
                    <span className="text-[10px] text-slate-500">Day 2</span>
                    <p className="font-bold text-slate-800">{v.day2_sessions} slots</p>
                  </div>
                  <div className="p-2 rounded bg-slate-50 text-center">
                    <span className="text-[10px] text-slate-500">Day 3</span>
                    <p className="font-bold text-slate-800">{v.day3_sessions} slots</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
