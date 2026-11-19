"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SessionExecution } from "@/types/live";
import { LiveStatusBadge } from "./live-status-badge";
import {
  AlertOctagon,
  Clock,
  MapPin,
  Search,
  Radio,
  Flame,
  Calendar,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface CancelledCompetitionsViewProps {
  initialSessions: SessionExecution[];
}

export function CancelledCompetitionsView({ initialSessions }: CancelledCompetitionsViewProps) {
  const [sessions] = useState<SessionExecution[]>(initialSessions);
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = sessions.filter((s) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.competition_name_english.toLowerCase().includes(q) ||
        s.competition_code.toLowerCase().includes(q) ||
        s.venue_name.toLowerCase().includes(q) ||
        s.schedule_code.toLowerCase().includes(q) ||
        (s.cancellation_reason && s.cancellation_reason.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-red-100 text-red-700 rounded-lg">
              <AlertOctagon className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Cancelled Competitions
              </h1>
              <p className="text-sm text-slate-500">
                Competitions withdrawn or cancelled with mandatory justifications and historical record preservation.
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
          Showing {filtered.length} Cancelled Session(s)
        </span>
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search cancelled contest, reason..."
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
                <th className="py-3.5 px-4">Mandatory Cancellation Reason</th>
                <th className="py-3.5 px-4">Cancelled By</th>
                <th className="py-3.5 px-4">Cancellation Time</th>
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
                    <span className="px-2 py-0.5 rounded bg-red-50 text-red-800 font-medium border border-red-200 text-[11px]">
                      Day {s.event_day}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 font-medium">{s.venue_name}</td>
                  <td className="py-3.5 px-4 text-red-800 font-medium italic max-w-sm">
                    "{s.cancellation_reason || "Administrative cancellation"}"
                  </td>
                  <td className="py-3.5 px-4 text-slate-700">{s.cancelled_by_name || "Admin"}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-500 text-[11px]">
                    {s.cancelled_at ? new Date(s.cancelled_at).toLocaleString() : "--"}
                  </td>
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
