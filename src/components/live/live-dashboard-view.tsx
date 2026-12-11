"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  SessionExecution,
  LiveDashboardSummary,
  CompetitionExecutionStatus,
  VenueLiveStatus,
} from "@/types/live";
import { LiveStatusBadge } from "./live-status-badge";
import { VenueLocationMap } from "./venue-location-map";
import {
  startCompetitionAction,
  pauseCompetitionAction,
  resumeCompetitionAction,
  completeCompetitionAction,
  cancelCompetitionAction,
} from "@/lib/live/actions";
import { formatDuration } from "@/lib/live/store";
import {
  Radio,
  PauseCircle,
  PlayCircle,
  CheckCircle2,
  AlertOctagon,
  Clock,
  Calendar,
  MapPin,
  Users,
  Search,
  Filter,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  Flame,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

interface LiveDashboardViewProps {
  initialSessions: SessionExecution[];
  initialSummary: LiveDashboardSummary;
  venues: Array<{ id: string; venue_name: string }>;
  venuesByDay?: Record<1 | 2 | 3, VenueLiveStatus[]>;
  campusMapsUrl?: string;
  venueMapsUrls?: Record<string, string>;
  venueDirections?: Record<string, string>;
}

export function LiveDashboardView({
  initialSessions,
  initialSummary,
  venues,
  venuesByDay,
  campusMapsUrl,
  venueMapsUrls,
  venueDirections,
}: LiveDashboardViewProps) {
  const [sessions, setSessions] = useState<SessionExecution[]>(initialSessions);
  const [summary, setSummary] = useState<LiveDashboardSummary>(initialSummary);
  const [selectedDay, setSelectedDay] = useState<string>("ALL");
  const [selectedVenue, setSelectedVenue] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeTab, setActiveTab] = useState<string>("live");
  const [isPending, startTransition] = useTransition();

  // Dialog states for controlled actions
  const [selectedSession, setSelectedSession] = useState<SessionExecution | null>(null);
  const [activeActionModal, setActiveActionModal] = useState<
    "START" | "PAUSE" | "RESUME" | "COMPLETE" | "CANCEL" | null
  >(null);
  const [pauseReason, setPauseReason] = useState<string>("");
  const [cancelReason, setCancelReason] = useState<string>("");
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Auto-tick every second to update live durations & elapsed timers
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Filtered session list
  const filteredSessions = sessions.filter((s) => {
    if (selectedDay !== "ALL" && s.event_day.toString() !== selectedDay) return false;
    if (selectedVenue !== "ALL" && s.venue_id !== selectedVenue) return false;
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

  const liveSessions = filteredSessions.filter((s) => s.status === "LIVE");
  const pausedSessions = filteredSessions.filter((s) => s.status === "PAUSED");
  const upcomingSessions = filteredSessions.filter(
    (s) =>
      s.status === "STARTING_SOON" ||
      s.status === "REGISTRATION_CLOSED" ||
      s.status === "SCHEDULED" ||
      s.status === "REGISTRATION_OPEN" ||
      s.status === "CLOSING_SOON"
  );
  const completedSessions = filteredSessions.filter((s) => s.status === "COMPLETED");
  const cancelledSessions = filteredSessions.filter((s) => s.status === "CANCELLED");

  // Handlers for stage management actions
  const handleOpenAction = (
    session: SessionExecution,
    action: "START" | "PAUSE" | "RESUME" | "COMPLETE" | "CANCEL"
  ) => {
    setSelectedSession(session);
    setActiveActionModal(action);
    setPauseReason("");
    setCancelReason("");
    setActionMessage(null);
  };

  const handleConfirmStart = () => {
    if (!selectedSession) return;
    startTransition(async () => {
      const res = await startCompetitionAction(selectedSession.schedule_id);
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((s) => (s.schedule_id === res.session!.schedule_id ? res.session! : s))
        );
        setActionMessage({ type: "success", text: res.message });
        setTimeout(() => setActiveActionModal(null), 1200);
      } else {
        setActionMessage({ type: "error", text: res.message });
      }
    });
  };

  const handleConfirmPause = () => {
    if (!selectedSession || !pauseReason.trim()) return;
    startTransition(async () => {
      const res = await pauseCompetitionAction(selectedSession.schedule_id, pauseReason.trim());
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((s) => (s.schedule_id === res.session!.schedule_id ? res.session! : s))
        );
        setActionMessage({ type: "success", text: res.message });
        setTimeout(() => setActiveActionModal(null), 1200);
      } else {
        setActionMessage({ type: "error", text: res.message });
      }
    });
  };

  const handleConfirmResume = () => {
    if (!selectedSession) return;
    startTransition(async () => {
      const res = await resumeCompetitionAction(selectedSession.schedule_id);
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((s) => (s.schedule_id === res.session!.schedule_id ? res.session! : s))
        );
        setActionMessage({ type: "success", text: res.message });
        setTimeout(() => setActiveActionModal(null), 1200);
      } else {
        setActionMessage({ type: "error", text: res.message });
      }
    });
  };

  const handleConfirmComplete = () => {
    if (!selectedSession) return;
    startTransition(async () => {
      const res = await completeCompetitionAction(selectedSession.schedule_id);
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((s) => (s.schedule_id === res.session!.schedule_id ? res.session! : s))
        );
        setActionMessage({ type: "success", text: res.message });
        setTimeout(() => setActiveActionModal(null), 1200);
      } else {
        setActionMessage({ type: "error", text: res.message });
      }
    });
  };

  const handleConfirmCancel = () => {
    if (!selectedSession || !cancelReason.trim()) return;
    startTransition(async () => {
      const res = await cancelCompetitionAction(selectedSession.schedule_id, cancelReason.trim());
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((s) => (s.schedule_id === res.session!.schedule_id ? res.session! : s))
        );
        setActionMessage({ type: "success", text: res.message });
        setTimeout(() => setActiveActionModal(null), 1200);
      } else {
        setActionMessage({ type: "error", text: res.message });
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Navigation Hub */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-rose-100 text-rose-700 rounded-lg">
              <Radio className="h-6 w-6 animate-pulse" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Live Competition Dashboard
              </h1>
              <p className="text-sm text-slate-500">
                Phase 12: Real-time stage orchestration, session execution state machine, and venue coordination.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/live/control">
            <Button variant="default" className="bg-[#829B91] hover:bg-[#6f857d] text-white gap-1.5 shadow-sm">
              <Flame className="h-4 w-4" />
              Stage Control Desk
            </Button>
          </Link>
          <Link href="/live/venues">
            <Button variant="outline" className="gap-1.5 border-slate-300">
              <MapPin className="h-4 w-4 text-emerald-700" />
              Venue-Wise Status
            </Button>
          </Link>
          <Link href="/live/history">
            <Button variant="outline" className="gap-1.5 border-slate-300">
              <Clock className="h-4 w-4 text-slate-600" />
              Status Audit History
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. 10 Dynamic KPI Summary Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-10 gap-3">
        <Card className="bg-white border-slate-200 shadow-sm p-3 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total</span>
          <span className="text-2xl font-bold text-slate-900 mt-1">{summary.total_competitions}</span>
          <span className="text-[10px] text-slate-400 mt-1">Catalog Slots</span>
        </Card>

        <Card className="bg-blue-50/50 border-blue-200 shadow-sm p-3 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider">Scheduled</span>
          <span className="text-2xl font-bold text-blue-900 mt-1">{summary.scheduled_competitions}</span>
          <span className="text-[10px] text-blue-600/80 mt-1">Pending Start</span>
        </Card>

        <Card className="bg-emerald-50/50 border-emerald-200 shadow-sm p-3 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">Reg. Open</span>
          <span className="text-2xl font-bold text-emerald-900 mt-1">{summary.registration_open}</span>
          <span className="text-[10px] text-emerald-600/80 mt-1">Accepting</span>
        </Card>

        <Card className="bg-amber-50/50 border-amber-200 shadow-sm p-3 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">Closing Soon</span>
          <span className="text-2xl font-bold text-amber-900 mt-1">{summary.closing_soon}</span>
          <span className="text-[10px] text-amber-600/80 mt-1">T-10m Cutoff</span>
        </Card>

        <Card className="bg-slate-100/70 border-slate-300 shadow-sm p-3 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider">Reg. Closed</span>
          <span className="text-2xl font-bold text-slate-900 mt-1">{summary.registration_closed}</span>
          <span className="text-[10px] text-slate-500 mt-1">Locked Slots</span>
        </Card>

        <Card className="bg-indigo-50/50 border-indigo-200 shadow-sm p-3 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-indigo-700 uppercase tracking-wider">Starting Soon</span>
          <span className="text-2xl font-bold text-indigo-900 mt-1">{summary.starting_soon}</span>
          <span className="text-[10px] text-indigo-600/80 mt-1">Ready on Deck</span>
        </Card>

        <Card className="bg-rose-50 border-rose-300 shadow-sm p-3 flex flex-col justify-between ring-1 ring-rose-300">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">Live Now</span>
            <span className="h-2 w-2 rounded-full bg-rose-600 animate-ping" />
          </div>
          <span className="text-2xl font-extrabold text-rose-900 mt-1">{summary.live_competitions}</span>
          <span className="text-[10px] text-rose-600 font-medium mt-1">Active Stages</span>
        </Card>

        <Card className="bg-amber-100/60 border-amber-300 shadow-sm p-3 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-amber-900 uppercase tracking-wider">Paused</span>
          <span className="text-2xl font-bold text-amber-950 mt-1">{summary.paused_competitions}</span>
          <span className="text-[10px] text-amber-800/80 mt-1">Stage Holds</span>
        </Card>

        <Card className="bg-teal-50/50 border-teal-200 shadow-sm p-3 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-teal-700 uppercase tracking-wider">Completed</span>
          <span className="text-2xl font-bold text-teal-900 mt-1">{summary.completed_competitions}</span>
          <span className="text-[10px] text-teal-600/80 mt-1">Scored & Closed</span>
        </Card>

        <Card className="bg-red-50/50 border-red-200 shadow-sm p-3 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-red-700 uppercase tracking-wider">Cancelled</span>
          <span className="text-2xl font-bold text-red-900 mt-1">{summary.cancelled_competitions}</span>
          <span className="text-[10px] text-red-600/80 mt-1">Withdrawn</span>
        </Card>
      </div>

      {/* 3. Global Filter Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Event Day Selector */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setSelectedDay("ALL")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                selectedDay === "ALL" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All Days
            </button>
            <button
              onClick={() => setSelectedDay("1")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                selectedDay === "1" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Day 1 (17 Dec)
            </button>
            <button
              onClick={() => setSelectedDay("2")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                selectedDay === "2" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Day 2 (18 Dec)
            </button>
            <button
              onClick={() => setSelectedDay("3")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                selectedDay === "3" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Day 3 (19 Dec)
            </button>
          </div>

          {/* Venue Dropdown */}
          <select
            value={selectedVenue}
            onChange={(e) => setSelectedVenue(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#829B91]"
          >
            <option value="ALL">All Venues ({venues.length})</option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.venue_name}
              </option>
            ))}
          </select>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search competition, venue, or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-xs border-slate-300"
          />
        </div>
      </div>

      {/* 4. Tabbed Sections for Operational Views */}
      <Tabs defaultValue="live" value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-slate-100 p-1 border border-slate-200">
          <TabsTrigger value="live" className="text-xs font-medium gap-1.5 data-[state=active]:bg-white">
            <Radio className="h-3.5 w-3.5 text-rose-600" />
            Currently Live ({liveSessions.length})
          </TabsTrigger>
          <TabsTrigger value="paused" className="text-xs font-medium gap-1.5 data-[state=active]:bg-white">
            <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
            Paused ({pausedSessions.length})
          </TabsTrigger>
          <TabsTrigger value="upcoming" className="text-xs font-medium gap-1.5 data-[state=active]:bg-white">
            <Calendar className="h-3.5 w-3.5 text-indigo-600" />
            Upcoming & Ready ({upcomingSessions.length})
          </TabsTrigger>
          <TabsTrigger value="completed" className="text-xs font-medium gap-1.5 data-[state=active]:bg-white">
            <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
            Completed ({completedSessions.length})
          </TabsTrigger>
          <TabsTrigger value="cancelled" className="text-xs font-medium gap-1.5 data-[state=active]:bg-white">
            <AlertOctagon className="h-3.5 w-3.5 text-red-600" />
            Cancelled ({cancelledSessions.length})
          </TabsTrigger>
          <TabsTrigger value="all" className="text-xs font-medium gap-1.5 data-[state=active]:bg-white">
            All Sessions ({filteredSessions.length})
          </TabsTrigger>
        </TabsList>

        {/* SECTION A: CURRENTLY LIVE SESSIONS */}
        <TabsContent value="live" className="space-y-4">
          {liveSessions.length === 0 ? (
            <Card className="p-8 text-center border-dashed border-slate-300">
              <Radio className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <h3 className="text-base font-semibold text-slate-700">No Competitions Currently Live</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                No active stages are executing right now. Check the "Upcoming & Ready" tab to start scheduled competitions when stage coordinators are ready.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {liveSessions.map((session) => (
                <Card
                  key={session.schedule_id}
                  className="bg-white border-rose-300 shadow-md ring-1 ring-rose-200 overflow-hidden"
                >
                  <div className="bg-rose-50 border-b border-rose-200 px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <LiveStatusBadge status={session.status} />
                      <span className="text-xs font-mono font-semibold text-slate-700">
                        {session.schedule_code}
                      </span>
                    </div>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white text-slate-800 border">
                      Day {session.event_day}
                    </span>
                  </div>

                  <CardContent className="p-5 space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 leading-tight">
                        {session.competition_name_english}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">{session.competition_name_telugu}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div>
                        <span className="text-slate-400 block">Stage / Venue</span>
                        <span className="font-semibold text-slate-800 flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3.5 w-3.5 text-rose-600" />
                          {session.venue_name}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Registered Participants</span>
                        <span className="font-semibold text-slate-800 flex items-center gap-1 mt-0.5">
                          <Users className="h-3.5 w-3.5 text-slate-600" />
                          {session.total_registered} ({session.present_count} Present)
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Scheduled Window</span>
                        <span className="font-medium text-slate-700">
                          {session.scheduled_start_time} - {session.scheduled_end_time} ({session.expected_duration_minutes}m)
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Started By</span>
                        <span className="font-medium text-slate-700">
                          {session.started_by_name || "Authorized Staff"}
                        </span>
                      </div>
                    </div>

                    {/* Live Duration Counter & Overrun Banner */}
                    <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between shadow-inner">
                      <div>
                        <span className="text-[10px] tracking-wider uppercase text-rose-400 font-semibold block">
                          Net Active Duration
                        </span>
                        <span className="text-3xl font-mono font-bold tracking-tight text-white">
                          {formatDuration(session.net_active_seconds)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block">Total Paused Time</span>
                        <span className="text-sm font-mono text-amber-300">
                          {formatDuration(session.total_paused_seconds)}
                        </span>
                        {session.is_overrun && (
                          <span className="text-[11px] font-bold text-rose-400 block mt-1 animate-pulse">
                            ⚠️ Overrun +{Math.round(session.overrun_seconds / 60)}m
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Live Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenAction(session, "PAUSE")}
                          className="border-amber-400 text-amber-800 hover:bg-amber-50 gap-1 text-xs"
                        >
                          <PauseCircle className="h-4 w-4 text-amber-600" />
                          Pause Session
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleOpenAction(session, "COMPLETE")}
                          className="bg-teal-600 hover:bg-teal-700 text-white gap-1 text-xs shadow-sm"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Mark Completed
                        </Button>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link href={`/attendance/students?competition_id=${session.competition_id}`}>
                          <Button variant="ghost" size="sm" className="text-xs text-slate-600 hover:text-slate-900 gap-1">
                            <Users className="h-3.5 w-3.5" />
                            Attendance Desk
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenAction(session, "CANCEL")}
                          className="text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* SECTION B: PAUSED COMPETITIONS */}
        <TabsContent value="paused" className="space-y-4">
          {pausedSessions.length === 0 ? (
            <Card className="p-8 text-center border-dashed border-slate-300">
              <CheckCircle2 className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <h3 className="text-base font-semibold text-slate-700">No Competitions Paused</h3>
              <p className="text-xs text-slate-500 mt-1">
                All active stages are progressing normally without administrative holds.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pausedSessions.map((session) => (
                <Card
                  key={session.schedule_id}
                  className="bg-white border-amber-300 shadow-sm ring-1 ring-amber-200"
                >
                  <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <LiveStatusBadge status={session.status} />
                      <span className="text-xs font-mono font-semibold text-slate-700">
                        {session.schedule_code}
                      </span>
                    </div>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white text-slate-800 border">
                      Day {session.event_day}
                    </span>
                  </div>

                  <CardContent className="p-5 space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 leading-tight">
                        {session.competition_name_english}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">{session.competition_name_telugu}</p>
                    </div>

                    <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs">
                      <span className="font-semibold text-amber-900 block mb-1">
                        Mandatory Pause Justification:
                      </span>
                      <p className="text-amber-800 italic">"{session.current_pause_reason || "Stage check in progress"}"</p>
                      <div className="mt-2 pt-2 border-t border-amber-200 text-[11px] text-amber-700 flex justify-between">
                        <span>Paused by: {session.current_pause_by_name || "Stage Coordinator"}</span>
                        <span>Paused at: {session.current_pause_started_at ? new Date(session.current_pause_started_at).toLocaleTimeString() : "Recent"}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border text-xs">
                      <div>
                        <span className="text-slate-400 block">Accumulated Active Time</span>
                        <span className="font-mono font-bold text-slate-800 text-base">
                          {formatDuration(session.net_active_seconds)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Venue / Stage</span>
                        <span className="font-semibold text-slate-800 flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-600" />
                          {session.venue_name}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t">
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleOpenAction(session, "RESUME")}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs shadow-sm font-semibold"
                      >
                        <PlayCircle className="h-4 w-4" />
                        Resume Competition
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenAction(session, "COMPLETE")}
                        className="text-xs text-teal-800 border-teal-300 hover:bg-teal-50"
                      >
                        Complete Session
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* SECTION C: UPCOMING COMPETITIONS */}
        <TabsContent value="upcoming" className="space-y-4">
          <Card className="border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Slot Code</th>
                    <th className="py-3 px-4">Competition</th>
                    <th className="py-3 px-4">Day</th>
                    <th className="py-3 px-4">Scheduled Time</th>
                    <th className="py-3 px-4">Venue</th>
                    <th className="py-3 px-4">Participants</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {upcomingSessions.map((session) => (
                    <tr key={session.schedule_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-slate-700">
                        {session.schedule_code}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900 block">
                          {session.competition_name_english}
                        </span>
                        <span className="text-[11px] text-slate-500">{session.competition_code}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium border text-[11px]">
                          Day {session.event_day}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-800">
                        {session.scheduled_start_time} - {session.scheduled_end_time}
                      </td>
                      <td className="py-3 px-4 text-slate-700 font-medium">
                        {session.venue_name}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {session.total_registered} registered
                      </td>
                      <td className="py-3 px-4">
                        <LiveStatusBadge status={session.status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleOpenAction(session, "START")}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs gap-1 shadow-sm h-7"
                        >
                          <PlayCircle className="h-3.5 w-3.5" />
                          Start Live
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* SECTION D: RECENTLY COMPLETED COMPETITIONS */}
        <TabsContent value="completed" className="space-y-4">
          <Card className="border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Slot Code</th>
                    <th className="py-3 px-4">Competition</th>
                    <th className="py-3 px-4">Day</th>
                    <th className="py-3 px-4">Venue</th>
                    <th className="py-3 px-4">Actual Start</th>
                    <th className="py-3 px-4">Actual Completion</th>
                    <th className="py-3 px-4">Net Duration</th>
                    <th className="py-3 px-4">Completed By</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {completedSessions.map((session) => (
                    <tr key={session.schedule_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-slate-700">
                        {session.schedule_code}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900 block">
                          {session.competition_name_english}
                        </span>
                        <span className="text-[11px] text-slate-500">{session.competition_code}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 font-medium border border-teal-200 text-[11px]">
                          Day {session.event_day}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {session.venue_name}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700">
                        {session.actual_start_at ? new Date(session.actual_start_at).toLocaleTimeString() : "--:--"}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700">
                        {session.actual_completed_at ? new Date(session.actual_completed_at).toLocaleTimeString() : "--:--"}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-teal-700">
                        {formatDuration(session.net_active_seconds)}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {session.completed_by_name || "Super Admin"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <LiveStatusBadge status={session.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* SECTION E: CANCELLED COMPETITIONS */}
        <TabsContent value="cancelled" className="space-y-4">
          <Card className="border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Slot Code</th>
                    <th className="py-3 px-4">Competition</th>
                    <th className="py-3 px-4">Day</th>
                    <th className="py-3 px-4">Venue</th>
                    <th className="py-3 px-4">Cancellation Reason</th>
                    <th className="py-3 px-4">Cancelled By</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cancelledSessions.map((session) => (
                    <tr key={session.schedule_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-slate-700">
                        {session.schedule_code}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900 block">
                          {session.competition_name_english}
                        </span>
                        <span className="text-[11px] text-slate-500">{session.competition_code}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-red-50 text-red-800 font-medium border border-red-200 text-[11px]">
                          Day {session.event_day}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {session.venue_name}
                      </td>
                      <td className="py-3 px-4 text-red-700 italic max-w-xs">
                        "{session.cancellation_reason || "Administrative cancellation"}"
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {session.cancelled_by_name || "Admin"}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">
                        {session.cancelled_at ? new Date(session.cancelled_at).toLocaleString() : "--"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <LiveStatusBadge status={session.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* SECTION F: ALL SESSIONS MATRIX */}
        <TabsContent value="all" className="space-y-4">
          <Card className="border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Slot</th>
                    <th className="py-3 px-4">Competition</th>
                    <th className="py-3 px-4">Day</th>
                    <th className="py-3 px-4">Time</th>
                    <th className="py-3 px-4">Venue</th>
                    <th className="py-3 px-4">Execution Status</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSessions.map((session) => (
                    <tr key={session.schedule_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-slate-700">
                        {session.schedule_code}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900 block">
                          {session.competition_name_english}
                        </span>
                        <span className="text-[11px] text-slate-500">{session.competition_code}</span>
                      </td>
                      <td className="py-3 px-4">Day {session.event_day}</td>
                      <td className="py-3 px-4 font-mono text-slate-700">
                        {session.scheduled_start_time} - {session.scheduled_end_time}
                      </td>
                      <td className="py-3 px-4 text-slate-700 font-medium">
                        {session.venue_name}
                      </td>
                      <td className="py-3 px-4">
                        <LiveStatusBadge status={session.status} />
                      </td>
                      <td className="py-3 px-4 font-mono">
                        {session.actual_start_at ? formatDuration(session.net_active_seconds) : "--:--"}
                      </td>
                      <td className="py-3 px-4 text-right space-x-1">
                        {session.status !== "LIVE" && session.status !== "COMPLETED" && session.status !== "CANCELLED" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenAction(session, "START")}
                            className="text-xs h-7 border-emerald-300 text-emerald-800 hover:bg-emerald-50"
                          >
                            Start
                          </Button>
                        )}
                        {session.status === "LIVE" && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenAction(session, "PAUSE")}
                              className="text-xs h-7 border-amber-300 text-amber-800 hover:bg-amber-50"
                            >
                              Pause
                            </Button>
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => handleOpenAction(session, "COMPLETE")}
                              className="text-xs h-7 bg-teal-600 hover:bg-teal-700 text-white"
                            >
                              Complete
                            </Button>
                          </>
                        )}
                        {session.status === "PAUSED" && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleOpenAction(session, "RESUME")}
                            className="text-xs h-7 bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            Resume
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ==============================================================================
          INTERACTIVE CAMPUS STAGE MAP & WAYFINDING (PARTICIPANTS & TEACHERS)
      ============================================================================== */}
      {venuesByDay && (() => {
        const mapDay: 1 | 2 | 3 = selectedDay === "2" ? 2 : selectedDay === "3" ? 3 : 1;
        return (
          <VenueLocationMap
            venues={venuesByDay[mapDay] || []}
            selectedDay={mapDay}
            campusMapsUrl={campusMapsUrl}
            venueMapsUrls={venueMapsUrls}
            venueDirections={venueDirections}
          />
        );
      })()}

      {/* ==============================================================================
          ACTION CONFIRMATION MODALS (STRICT ADMINISTRATIVE CONTROLS)
      ============================================================================== */}

      {/* 1. START CONFIRMATION MODAL */}
      <Dialog
        open={activeActionModal === "START"}
        onOpenChange={(open) => !open && setActiveActionModal(null)}
      >
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <PlayCircle className="h-5 w-5 text-emerald-600" />
              Confirm Competition Start
            </DialogTitle>
            <DialogDescription className="text-slate-500 text-xs">
              This will transition the competition execution state to LIVE, start the official stage duration timer, and notify dashboard operators.
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs space-y-2">
              <div>
                <span className="text-slate-400 block">Competition</span>
                <span className="font-bold text-slate-900 text-sm">
                  {selectedSession.competition_name_english} ({selectedSession.competition_code})
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                <div>
                  <span className="text-slate-400 block">Event Day</span>
                  <span className="font-medium text-slate-800">Day {selectedSession.event_day} ({selectedSession.event_date})</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Venue / Stage</span>
                  <span className="font-medium text-slate-800">{selectedSession.venue_name}</span>
                </div>
              </div>
            </div>
          )}

          {actionMessage && (
            <div
              className={`p-3 rounded-lg text-xs font-medium ${
                actionMessage.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-red-50 text-red-800 border border-red-200"
              }`}
            >
              {actionMessage.text}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => setActiveActionModal(null)}
            >
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              disabled={isPending}
              onClick={handleConfirmStart}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            >
              {isPending ? "Starting..." : "Yes, Start Live"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 2. PAUSE MODAL (MANDATORY REASON) */}
      <Dialog
        open={activeActionModal === "PAUSE"}
        onOpenChange={(open) => !open && setActiveActionModal(null)}
      >
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <PauseCircle className="h-5 w-5 text-amber-600" />
              Pause Active Competition
            </DialogTitle>
            <DialogDescription className="text-slate-500 text-xs">
              Pausing will freeze the net active duration timer. A mandatory reason is required for stage audit records.
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <div className="space-y-3">
              <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-xs">
                <span className="text-amber-900 font-semibold block">
                  {selectedSession.competition_name_english} at {selectedSession.venue_name}
                </span>
                <span className="text-amber-700 text-[11px]">
                  Net Duration So Far: {formatDuration(selectedSession.net_active_seconds)}
                </span>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Reason for Pause (Mandatory) <span className="text-red-500">*</span>
                </label>
                <Textarea
                  placeholder="e.g. Audio check, stage mic replacement, judge briefing..."
                  value={pauseReason}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setPauseReason(e.target.value)}
                  className="text-xs border-slate-300 min-h-[80px]"
                />
              </div>
            </div>
          )}

          {actionMessage && (
            <div
              className={`p-3 rounded-lg text-xs font-medium ${
                actionMessage.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-red-50 text-red-800 border border-red-200"
              }`}
            >
              {actionMessage.text}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => setActiveActionModal(null)}
            >
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              disabled={isPending || pauseReason.trim().length < 5}
              onClick={handleConfirmPause}
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold"
            >
              {isPending ? "Pausing..." : "Confirm Pause"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 3. RESUME CONFIRMATION MODAL */}
      <Dialog
        open={activeActionModal === "RESUME"}
        onOpenChange={(open) => !open && setActiveActionModal(null)}
      >
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <PlayCircle className="h-5 w-5 text-emerald-600" />
              Resume Competition
            </DialogTitle>
            <DialogDescription className="text-slate-500 text-xs">
              Resuming will end the pause hold and resume counting net active duration.
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs space-y-2">
              <span className="font-bold text-slate-900 block text-sm">
                {selectedSession.competition_name_english}
              </span>
              <p className="text-slate-600">Venue: {selectedSession.venue_name}</p>
              <p className="text-amber-800 italic">Previous pause reason: "{selectedSession.current_pause_reason}"</p>
            </div>
          )}

          {actionMessage && (
            <div
              className={`p-3 rounded-lg text-xs font-medium ${
                actionMessage.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-red-50 text-red-800 border border-red-200"
              }`}
            >
              {actionMessage.text}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => setActiveActionModal(null)}
            >
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              disabled={isPending}
              onClick={handleConfirmResume}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            >
              {isPending ? "Resuming..." : "Yes, Resume Live"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 4. COMPLETE CONFIRMATION MODAL */}
      <Dialog
        open={activeActionModal === "COMPLETE"}
        onOpenChange={(open) => !open && setActiveActionModal(null)}
      >
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <CheckCircle2 className="h-5 w-5 text-teal-600" />
              Mark Competition Completed
            </DialogTitle>
            <DialogDescription className="text-slate-500 text-xs">
              Are you sure you want to mark this competition as completed? This will finalize actual duration and lock execution state.
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <div className="bg-teal-50 p-4 rounded-lg border border-teal-200 text-xs space-y-2">
              <span className="font-bold text-teal-950 block text-sm">
                {selectedSession.competition_name_english} ({selectedSession.schedule_code})
              </span>
              <div className="grid grid-cols-2 gap-2 text-teal-900 pt-1">
                <div>Venue: {selectedSession.venue_name}</div>
                <div>Net Active: {formatDuration(selectedSession.net_active_seconds)}</div>
              </div>
            </div>
          )}

          {actionMessage && (
            <div
              className={`p-3 rounded-lg text-xs font-medium ${
                actionMessage.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-red-50 text-red-800 border border-red-200"
              }`}
            >
              {actionMessage.text}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => setActiveActionModal(null)}
            >
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              disabled={isPending}
              onClick={handleConfirmComplete}
              className="bg-teal-600 hover:bg-teal-700 text-white font-semibold"
            >
              {isPending ? "Completing..." : "Yes, Mark Completed"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 5. CANCEL MODAL (MANDATORY REASON) */}
      <Dialog
        open={activeActionModal === "CANCEL"}
        onOpenChange={(open) => !open && setActiveActionModal(null)}
      >
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <AlertOctagon className="h-5 w-5 text-red-600" />
              Cancel Competition Session
            </DialogTitle>
            <DialogDescription className="text-slate-500 text-xs">
              Cancellation is permanent. All registration and student records will be preserved for history. A mandatory cancellation reason is required.
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <div className="space-y-3">
              <div className="bg-red-50 p-3 rounded-lg border border-red-200 text-xs">
                <span className="text-red-900 font-semibold block">
                  {selectedSession.competition_name_english} at {selectedSession.venue_name}
                </span>
                <span className="text-red-700 text-[11px]">Day {selectedSession.event_day} ({selectedSession.scheduled_start_time})</span>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Cancellation Reason (Mandatory) <span className="text-red-500">*</span>
                </label>
                <Textarea
                  placeholder="Explain why this competition session is being cancelled..."
                  value={cancelReason}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCancelReason(e.target.value)}
                  className="text-xs border-slate-300 min-h-[80px]"
                />
              </div>
            </div>
          )}

          {actionMessage && (
            <div
              className={`p-3 rounded-lg text-xs font-medium ${
                actionMessage.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-red-50 text-red-800 border border-red-200"
              }`}
            >
              {actionMessage.text}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => setActiveActionModal(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={isPending || cancelReason.trim().length < 5}
              onClick={handleConfirmCancel}
              className="bg-red-600 hover:bg-red-700 text-white font-semibold"
            >
              {isPending ? "Cancelling..." : "Confirm Cancellation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
