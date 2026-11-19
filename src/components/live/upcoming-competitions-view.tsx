"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SessionExecution } from "@/types/live";
import { LiveStatusBadge } from "./live-status-badge";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Search,
  PlayCircle,
  Radio,
  Flame,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface UpcomingCompetitionsViewProps {
  initialSessions: SessionExecution[];
}

export function UpcomingCompetitionsView({ initialSessions }: UpcomingCompetitionsViewProps) {
  const [sessions] = useState<SessionExecution[]>(initialSessions);
  const [selectedDay, setSelectedDay] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = sessions.filter((s) => {
    if (selectedDay !== "ALL" && s.event_day.toString() !== selectedDay) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.competition_name_english.toLowerCase().includes(q) ||
        s.competition_code.toLowerCase().includes(q) ||
        s.venue_name.toLowerCase().includes(q) ||
        s.schedule_code.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
              <Calendar className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Upcoming Competitions
              </h1>
              <p className="text-sm text-slate-500">
                Competitions scheduled across the 3 event days awaiting stage call and start execution.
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

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setSelectedDay("ALL")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${selectedDay === "ALL" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
          >
            All Days
          </button>
          <button
            onClick={() => setSelectedDay("1")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${selectedDay === "1" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
          >
            Day 1
          </button>
          <button
            onClick={() => setSelectedDay("2")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${selectedDay === "2" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
          >
            Day 2
          </button>
          <button
            onClick={() => setSelectedDay("3")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${selectedDay === "3" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
          >
            Day 3
          </button>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search upcoming contest, venue, or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-xs border-slate-300"
          />
        </div>
      </div>

      <Card className="border-slate-200 shadow-sm overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Slot</th>
                <th className="py-3.5 px-4">Competition</th>
                <th className="py-3.5 px-4">Day & Date</th>
                <th className="py-3.5 px-4">Time Window</th>
                <th className="py-3.5 px-4">Venue</th>
                <th className="py-3.5 px-4">Cutoff Time</th>
                <th className="py-3.5 px-4">Participants</th>
                <th className="py-3.5 px-4">Execution Status</th>
                <th className="py-3.5 px-4 text-right">Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.schedule_id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-medium text-slate-700">{s.schedule_code}</td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-slate-900 block">{s.competition_name_english}</span>
                    <span className="text-[11px] text-slate-500">{s.competition_code}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-medium text-slate-800 block">Day {s.event_day}</span>
                    <span className="text-slate-500 text-[11px]">{s.event_date}</span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-700">
                    {s.scheduled_start_time} - {s.scheduled_end_time}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 font-medium">{s.venue_name}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-600">{s.cutoff_time || "T-10m"}</td>
                  <td className="py-3.5 px-4 text-slate-600">{s.total_registered} registered</td>
                  <td className="py-3.5 px-4">
                    <LiveStatusBadge status={s.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Link href={`/live/control?search=${encodeURIComponent(s.schedule_code)}`}>
                      <Button variant="outline" size="sm" className="text-xs h-7 border-slate-300">
                        Launch Desk
                      </Button>
                    </Link>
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
