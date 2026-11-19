"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MultiSessionAggregation, SessionExecution } from "@/types/live";
import { LiveStatusBadge } from "./live-status-badge";
import { formatDuration } from "@/lib/live/store";
import {
  Layers,
  MapPin,
  Clock,
  Users,
  PlayCircle,
  PauseCircle,
  CheckCircle2,
  AlertOctagon,
  ChevronDown,
  ChevronRight,
  Flame,
  Radio,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface MultiSessionViewProps {
  initialAggregations: MultiSessionAggregation[];
}

export function MultiSessionView({ initialAggregations }: MultiSessionViewProps) {
  const [aggregations] = useState<MultiSessionAggregation[]>(initialAggregations);
  const [expandedCompId, setExpandedCompId] = useState<string | null>(
    aggregations[0]?.competition_id || null
  );

  const toggleExpand = (compId: string) => {
    setExpandedCompId((prev) => (prev === compId ? null : compId));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-purple-100 text-purple-700 rounded-lg">
              <Layers className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Multi-Session Competition Overview
              </h1>
              <p className="text-sm text-slate-500">
                Independent session-level execution tracking. Starting or pausing one session does not affect other sessions.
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

      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700">
        <span className="font-bold text-slate-900 block mb-0.5">
          Aggregation Rule Architecture:
        </span>
        Competition-level summary status reflects active stages: if any session is <span className="font-semibold text-rose-700">LIVE</span>, the competition shows LIVE; if any is <span className="font-semibold text-amber-700">PAUSED</span> without live sessions, it shows PAUSED; it is marked <span className="font-semibold text-teal-700">COMPLETED</span> only when all constituent sessions are completed.
      </div>

      <div className="space-y-4">
        {aggregations.map((agg) => {
          const isExpanded = expandedCompId === agg.competition_id;

          return (
            <Card key={agg.competition_id} className="border-slate-200 shadow-sm overflow-hidden bg-white">
              <div
                onClick={() => toggleExpand(agg.competition_id)}
                className="p-4 bg-slate-50/70 border-b flex items-center justify-between cursor-pointer hover:bg-slate-100/70 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500">
                        {agg.competition_code}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">
                        {agg.competition_name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-800">
                        {agg.total_sessions} Session(s)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right text-[11px] text-slate-500 hidden sm:block">
                    <span>{agg.completed_session_count} Completed</span>
                  </div>
                  <LiveStatusBadge status={agg.aggregated_status} />
                </div>
              </div>

              {isExpanded && (
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50/50 text-slate-600 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-4">Session Slot</th>
                          <th className="py-2.5 px-4">Session Name</th>
                          <th className="py-2.5 px-4">Day & Time</th>
                          <th className="py-2.5 px-4">Venue</th>
                          <th className="py-2.5 px-4">Duration</th>
                          <th className="py-2.5 px-4">Session Status</th>
                          <th className="py-2.5 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {agg.sessions.map((session) => (
                          <tr key={session.schedule_id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3 px-4 font-mono font-medium text-slate-700">
                              {session.schedule_code}
                            </td>
                            <td className="py-3 px-4 text-slate-800 font-medium">
                              {session.session_name}
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-600">
                              Day {session.event_day} ({session.scheduled_start_time} - {session.scheduled_end_time})
                            </td>
                            <td className="py-3 px-4 text-slate-700 font-medium">
                              {session.venue_name}
                            </td>
                            <td className="py-3 px-4 font-mono">
                              {session.actual_start_at ? formatDuration(session.net_active_seconds) : "--:--"}
                            </td>
                            <td className="py-3 px-4">
                              <LiveStatusBadge status={session.status} />
                            </td>
                            <td className="py-3 px-4 text-right">
                              <Link href={`/live/control?search=${encodeURIComponent(session.schedule_code)}`}>
                                <Button variant="outline" size="sm" className="text-xs h-7 border-slate-300">
                                  Control Session
                                </Button>
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
