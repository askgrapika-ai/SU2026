"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SessionExecution } from "@/types/live";
import { LiveStatusBadge } from "./live-status-badge";
import { formatDuration } from "@/lib/live/store";
import {
  CheckCircle2,
  Clock,
  MapPin,
  Users,
  Search,
  Radio,
  Flame,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface CompletedCompetitionsViewProps {
  initialSessions: SessionExecution[];
}

export function CompletedCompetitionsView({ initialSessions }: CompletedCompetitionsViewProps) {
  const [sessions] = useState<SessionExecution[]>(initialSessions);
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = sessions.filter((s) => {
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
            <span className="p-2 bg-teal-100 text-teal-700 rounded-lg">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Completed Competitions
              </h1>
              <p className="text-sm text-slate-500">
                Finalized festival stages with verified net execution durations and attendance records.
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

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-4">
        <span className="text-xs font-semibold text-slate-700">
          Showing {filtered.length} Completed Session(s)
        </span>
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search completed contest, venue..."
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
                <th className="py-3.5 px-4">Day</th>
                <th className="py-3.5 px-4">Venue</th>
                <th className="py-3.5 px-4">Actual Start</th>
                <th className="py-3.5 px-4">Actual Completion</th>
                <th className="py-3.5 px-4">Net Duration</th>
                <th className="py-3.5 px-4">Paused Duration</th>
                <th className="py-3.5 px-4">Completed By</th>
                <th className="py-3.5 px-4 text-right">Status</th>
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
                    <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 font-medium border border-teal-200 text-[11px]">
                      Day {s.event_day}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 font-medium">{s.venue_name}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-700">
                    {s.actual_start_at ? new Date(s.actual_start_at).toLocaleTimeString() : "--:--"}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-700">
                    {s.actual_completed_at ? new Date(s.actual_completed_at).toLocaleTimeString() : "--:--"}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-teal-700">
                    {formatDuration(s.net_active_seconds)}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-amber-700">
                    {formatDuration(s.total_paused_seconds)}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700">{s.completed_by_name || "Super Admin"}</td>
                  <td className="py-3.5 px-4 text-right">
                    <LiveStatusBadge status={s.status} />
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
