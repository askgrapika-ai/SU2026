"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  SessionExecution,
  CompetitionExecutionStatus,
  RescheduleCompetitionInput,
  AdminCorrectionInput,
} from "@/types/live";
import { LiveStatusBadge } from "./live-status-badge";
import {
  startCompetitionAction,
  pauseCompetitionAction,
  resumeCompetitionAction,
  completeCompetitionAction,
  cancelCompetitionAction,
  rescheduleCompetitionAction,
  adminCorrectionAction,
} from "@/lib/live/actions";
import { formatDuration } from "@/lib/live/store";
import {
  Radio,
  PauseCircle,
  PlayCircle,
  CheckCircle2,
  AlertOctagon,
  Calendar,
  Clock,
  MapPin,
  Search,
  Filter,
  ShieldCheck,
  ShieldAlert,
  Edit,
  ArrowRight,
  Flame,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CompetitionControlViewProps {
  initialSessions: SessionExecution[];
  venues: Array<{ id: string; venue_name: string }>;
}

export function CompetitionControlView({
  initialSessions,
  venues,
}: CompetitionControlViewProps) {
  const [sessions, setSessions] = useState<SessionExecution[]>(initialSessions);
  const [selectedDay, setSelectedDay] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedVenue, setSelectedVenue] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isPending, startTransition] = useTransition();

  // Dialog State
  const [selectedSession, setSelectedSession] = useState<SessionExecution | null>(null);
  const [activeModal, setActiveModal] = useState<
    "START" | "PAUSE" | "RESUME" | "COMPLETE" | "CANCEL" | "RESCHEDULE" | "CORRECTION" | null
  >(null);
  const [pauseReason, setPauseReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [rescheduleData, setRescheduleData] = useState({
    day: "1" as "1" | "2" | "3",
    startTime: "09:00",
    endTime: "11:00",
    venueId: venues[0]?.id || "",
    reason: "",
  });
  const [correctionTarget, setCorrectionTarget] = useState<CompetitionExecutionStatus>("SCHEDULED");
  const [correctionReason, setCorrectionReason] = useState("");
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Filtered Sessions
  const filteredSessions = sessions.filter((s) => {
    if (selectedDay !== "ALL" && s.event_day.toString() !== selectedDay) return false;
    if (selectedStatus !== "ALL" && s.status !== selectedStatus) return false;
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

  const openAction = (
    session: SessionExecution,
    modal: "START" | "PAUSE" | "RESUME" | "COMPLETE" | "CANCEL" | "RESCHEDULE" | "CORRECTION"
  ) => {
    setSelectedSession(session);
    setActiveModal(modal);
    setPauseReason("");
    setCancelReason("");
    setCorrectionReason("");
    setActionMessage(null);
    if (modal === "RESCHEDULE") {
      setRescheduleData({
        day: session.event_day.toString() as "1" | "2" | "3",
        startTime: session.scheduled_start_time,
        endTime: session.scheduled_end_time,
        venueId: session.venue_id,
        reason: "",
      });
    }
    if (modal === "CORRECTION") {
      setCorrectionTarget(session.status);
    }
  };

  const handleStart = () => {
    if (!selectedSession) return;
    startTransition(async () => {
      const res = await startCompetitionAction(selectedSession.schedule_id);
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((s) => (s.schedule_id === res.session!.schedule_id ? res.session! : s))
        );
        setActionMessage({ type: "success", text: res.message });
        setTimeout(() => setActiveModal(null), 1200);
      } else {
        setActionMessage({ type: "error", text: res.message });
      }
    });
  };

  const handlePause = () => {
    if (!selectedSession || !pauseReason.trim()) return;
    startTransition(async () => {
      const res = await pauseCompetitionAction(selectedSession.schedule_id, pauseReason.trim());
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((s) => (s.schedule_id === res.session!.schedule_id ? res.session! : s))
        );
        setActionMessage({ type: "success", text: res.message });
        setTimeout(() => setActiveModal(null), 1200);
      } else {
        setActionMessage({ type: "error", text: res.message });
      }
    });
  };

  const handleResume = () => {
    if (!selectedSession) return;
    startTransition(async () => {
      const res = await resumeCompetitionAction(selectedSession.schedule_id);
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((s) => (s.schedule_id === res.session!.schedule_id ? res.session! : s))
        );
        setActionMessage({ type: "success", text: res.message });
        setTimeout(() => setActiveModal(null), 1200);
      } else {
        setActionMessage({ type: "error", text: res.message });
      }
    });
  };

  const handleComplete = () => {
    if (!selectedSession) return;
    startTransition(async () => {
      const res = await completeCompetitionAction(selectedSession.schedule_id);
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((s) => (s.schedule_id === res.session!.schedule_id ? res.session! : s))
        );
        setActionMessage({ type: "success", text: res.message });
        setTimeout(() => setActiveModal(null), 1200);
      } else {
        setActionMessage({ type: "error", text: res.message });
      }
    });
  };

  const handleCancel = () => {
    if (!selectedSession || !cancelReason.trim()) return;
    startTransition(async () => {
      const res = await cancelCompetitionAction(selectedSession.schedule_id, cancelReason.trim());
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((s) => (s.schedule_id === res.session!.schedule_id ? res.session! : s))
        );
        setActionMessage({ type: "success", text: res.message });
        setTimeout(() => setActiveModal(null), 1200);
      } else {
        setActionMessage({ type: "error", text: res.message });
      }
    });
  };

  const handleReschedule = () => {
    if (!selectedSession || !rescheduleData.reason.trim()) return;
    startTransition(async () => {
      const res = await rescheduleCompetitionAction({
        schedule_id: selectedSession.schedule_id,
        event_day: Number(rescheduleData.day) as 1 | 2 | 3,
        event_date: `2026-12-${16 + Number(rescheduleData.day)}`,
        start_time: rescheduleData.startTime,
        end_time: rescheduleData.endTime,
        venue_id: rescheduleData.venueId,
        reason: rescheduleData.reason.trim(),
        user_name: "Admin Staff",
      });
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((s) => (s.schedule_id === res.session!.schedule_id ? res.session! : s))
        );
        setActionMessage({ type: "success", text: res.message });
        setTimeout(() => setActiveModal(null), 1200);
      } else {
        setActionMessage({ type: "error", text: res.message });
      }
    });
  };

  const handleCorrection = () => {
    if (!selectedSession) return;
    startTransition(async () => {
      const res = await adminCorrectionAction({
        schedule_id: selectedSession.schedule_id,
        target_status: correctionTarget,
        user_name: "Live Manager",
      });
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((s) => (s.schedule_id === res.session!.schedule_id ? res.session! : s))
        );
        setActionMessage({ type: "success", text: res.message });
        setTimeout(() => setActiveModal(null), 1200);
      } else {
        setActionMessage({ type: "error", text: res.message });
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-[#829B91]/20 text-[#292D32] rounded-lg">
              <Flame className="h-6 w-6 text-[#829B91]" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Competition Status Control
              </h1>
              <p className="text-sm text-slate-500">
                Authorized Stage Manager control desk to trigger execution state transitions across all festival sessions.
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
          <Link href="/live/venues">
            <Button variant="outline" className="border-slate-300 text-xs gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-slate-600" />
              Venue Live Status
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. Security & Transition Rules Banner */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-slate-900 block">
              Authorized State Machine Enforced
            </span>
            <p className="text-slate-600 mt-0.5">
              Ordinary transitions: <span className="font-mono">SCHEDULED &rarr; STARTING_SOON &rarr; LIVE &harr; PAUSED &rarr; COMPLETED</span>. 
              Registration closing does NOT auto-start stages. Venue Coordinators are restricted to their assigned stages.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded bg-white border border-slate-300 font-mono text-slate-700">
            {filteredSessions.length} Sessions Listed
          </span>
        </div>
      </div>

      {/* 3. Filter Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Day Filter */}
          <select
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium"
          >
            <option value="ALL">All Days</option>
            <option value="1">Day 1 (17 Dec)</option>
            <option value="2">Day 2 (18 Dec)</option>
            <option value="3">Day 3 (19 Dec)</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium"
          >
            <option value="ALL">All Execution Statuses</option>
            <option value="LIVE">LIVE NOW</option>
            <option value="PAUSED">PAUSED</option>
            <option value="STARTING_SOON">STARTING SOON</option>
            <option value="REGISTRATION_CLOSED">REGISTRATION CLOSED</option>
            <option value="REGISTRATION_OPEN">REGISTRATION OPEN</option>
            <option value="SCHEDULED">SCHEDULED</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>

          {/* Venue Filter */}
          <select
            value={selectedVenue}
            onChange={(e) => setSelectedVenue(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium"
          >
            <option value="ALL">All Venues</option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.venue_name}
              </option>
            ))}
          </select>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search code, competition, or stage..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-xs border-slate-300"
          />
        </div>
      </div>

      {/* 4. Stage Control Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Slot</th>
                <th className="py-3.5 px-4">Competition</th>
                <th className="py-3.5 px-4">Day & Time</th>
                <th className="py-3.5 px-4">Venue</th>
                <th className="py-3.5 px-4">Current Status</th>
                <th className="py-3.5 px-4">Duration</th>
                <th className="py-3.5 px-4 text-center">Stage Actions</th>
                <th className="py-3.5 px-4 text-right">More</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSessions.map((session) => (
                <tr key={session.schedule_id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-medium text-slate-700">
                    {session.schedule_code}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-slate-900 block">
                      {session.competition_name_english}
                    </span>
                    <span className="text-[11px] text-slate-500">{session.competition_code}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-medium text-slate-800 block">
                      Day {session.event_day}
                    </span>
                    <span className="font-mono text-slate-500 text-[11px]">
                      {session.scheduled_start_time} - {session.scheduled_end_time}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 font-medium">
                    {session.venue_name}
                  </td>
                  <td className="py-3.5 px-4">
                    <LiveStatusBadge status={session.status} />
                  </td>
                  <td className="py-3.5 px-4 font-mono">
                    {session.actual_start_at ? formatDuration(session.net_active_seconds) : "--:--"}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      {/* START CONTROL */}
                      {session.status !== "LIVE" && session.status !== "COMPLETED" && session.status !== "CANCELLED" && (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => openAction(session, "START")}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-7 px-2.5 shadow-sm"
                        >
                          <PlayCircle className="h-3.5 w-3.5 mr-1" />
                          Start
                        </Button>
                      )}

                      {/* LIVE STATE CONTROLS */}
                      {session.status === "LIVE" && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openAction(session, "PAUSE")}
                            className="border-amber-300 text-amber-800 hover:bg-amber-50 text-xs h-7 px-2.5 font-medium"
                          >
                            <PauseCircle className="h-3.5 w-3.5 mr-1 text-amber-600" />
                            Pause
                          </Button>
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => openAction(session, "COMPLETE")}
                            className="bg-teal-600 hover:bg-teal-700 text-white text-xs h-7 px-2.5 shadow-sm font-semibold"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                            Complete
                          </Button>
                        </>
                      )}

                      {/* PAUSED STATE RESUME */}
                      {session.status === "PAUSED" && (
                        <>
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => openAction(session, "RESUME")}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-7 px-2.5 shadow-sm font-semibold"
                          >
                            <PlayCircle className="h-3.5 w-3.5 mr-1" />
                            Resume
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openAction(session, "COMPLETE")}
                            className="text-xs h-7 px-2 text-teal-800 border-teal-300 hover:bg-teal-50"
                          >
                            Complete
                          </Button>
                        </>
                      )}

                      {/* COMPLETED STATE LOCKED */}
                      {session.status === "COMPLETED" && (
                        <span className="text-[11px] text-teal-700 font-semibold px-2 py-0.5 rounded bg-teal-50 border border-teal-200">
                          Finalized
                        </span>
                      )}

                      {/* CANCELLED STATE LOCKED */}
                      {session.status === "CANCELLED" && (
                        <span className="text-[11px] text-red-700 font-semibold px-2 py-0.5 rounded bg-red-50 border border-red-200">
                          Closed
                        </span>
                      )}
                    </div>
                  </td>

                  {/* MORE ACTIONS: RESCHEDULE, CANCEL, ADMIN OVERRIDE */}
                  <td className="py-3.5 px-4 text-right space-x-1">
                    {session.status !== "COMPLETED" && session.status !== "CANCELLED" && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openAction(session, "RESCHEDULE")}
                          className="text-xs h-7 px-2 text-slate-600 hover:text-slate-900"
                        >
                          Reschedule
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openAction(session, "CANCEL")}
                          className="text-xs h-7 px-2 text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openAction(session, "CORRECTION")}
                      className="text-xs h-7 px-2 text-[#426C5B] border-[#426C5B]/40 hover:bg-[#E8F0EB] hover:text-[#2A473B] font-semibold"
                      title="Change Event Status"
                    >
                      <Edit className="h-3 w-3 mr-1" />
                      <span>Status</span>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ==============================================================================
          ACTION MODALS (WITH PROMINENT COMPETITION, VENUE & DAY CONFIRMATION)
      ============================================================================== */}

      {/* 1. START MODAL */}
      <Dialog open={activeModal === "START"} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <PlayCircle className="h-5 w-5 text-emerald-600" />
              Start Competition Session
            </DialogTitle>
            <DialogDescription className="text-slate-500 text-xs">
              Are you sure you want to start this competition? This will mark it LIVE and record your name in the audit ledger.
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <div className="bg-emerald-50/50 p-4 rounded-lg border border-emerald-200 text-xs space-y-2">
              <div>
                <span className="text-emerald-800 font-bold text-sm block">
                  {selectedSession.competition_name_english}
                </span>
                <span className="text-emerald-700 font-mono text-[11px]">
                  {selectedSession.competition_code} • {selectedSession.schedule_code}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-emerald-200 text-emerald-900">
                <div>Venue: <span className="font-semibold">{selectedSession.venue_name}</span></div>
                <div>Day: <span className="font-semibold">Day {selectedSession.event_day}</span></div>
              </div>
            </div>
          )}

          {actionMessage && (
            <div className={`p-3 rounded-lg text-xs font-medium ${actionMessage.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
              {actionMessage.text}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" disabled={isPending} onClick={() => setActiveModal(null)}>
              Cancel
            </Button>
            <Button variant="default" size="sm" disabled={isPending} onClick={handleStart} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
              {isPending ? "Starting..." : "Confirm & Start Live"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 2. PAUSE MODAL */}
      <Dialog open={activeModal === "PAUSE"} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <PauseCircle className="h-5 w-5 text-amber-600" />
              Pause Live Session
            </DialogTitle>
            <DialogDescription className="text-slate-500 text-xs">
              A mandatory justification reason is required to pause active stage operations.
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <div className="space-y-3">
              <div className="bg-slate-50 p-3 rounded-lg border text-xs">
                <span className="font-bold text-slate-900 block">{selectedSession.competition_name_english}</span>
                <span className="text-slate-500">{selectedSession.venue_name} • Day {selectedSession.event_day}</span>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Reason for Pause (Mandatory) <span className="text-red-500">*</span>
                </label>
                <Textarea
                  placeholder="e.g. Audio adjustment, judge consultation, emergency check..."
                  value={pauseReason}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setPauseReason(e.target.value)}
                  className="text-xs min-h-[80px]"
                />
              </div>
            </div>
          )}

          {actionMessage && (
            <div className={`p-3 rounded-lg text-xs font-medium ${actionMessage.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
              {actionMessage.text}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" disabled={isPending} onClick={() => setActiveModal(null)}>
              Cancel
            </Button>
            <Button variant="default" size="sm" disabled={isPending || pauseReason.trim().length < 5} onClick={handlePause} className="bg-amber-600 hover:bg-amber-700 text-white font-semibold">
              {isPending ? "Pausing..." : "Confirm Pause"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 3. RESUME MODAL */}
      <Dialog open={activeModal === "RESUME"} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <PlayCircle className="h-5 w-5 text-emerald-600" />
              Resume Competition
            </DialogTitle>
            <DialogDescription className="text-slate-500 text-xs">
              This will transition the session back to LIVE and resume counting net active stage duration.
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <div className="bg-slate-50 p-4 rounded-lg border text-xs space-y-2">
              <span className="font-bold text-slate-900 block text-sm">{selectedSession.competition_name_english}</span>
              <p className="text-slate-600">{selectedSession.venue_name} • Day {selectedSession.event_day}</p>
              <p className="text-amber-800 italic">Held for: "{selectedSession.current_pause_reason}"</p>
            </div>
          )}

          {actionMessage && (
            <div className={`p-3 rounded-lg text-xs font-medium ${actionMessage.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
              {actionMessage.text}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" disabled={isPending} onClick={() => setActiveModal(null)}>
              Cancel
            </Button>
            <Button variant="default" size="sm" disabled={isPending} onClick={handleResume} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
              {isPending ? "Resuming..." : "Yes, Resume Live"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 4. COMPLETE MODAL */}
      <Dialog open={activeModal === "COMPLETE"} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <CheckCircle2 className="h-5 w-5 text-teal-600" />
              Mark Competition Completed
            </DialogTitle>
            <DialogDescription className="text-slate-500 text-xs">
              Are you sure you want to mark this competition as completed? This locks the final execution state and records net duration.
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <div className="bg-teal-50 p-4 rounded-lg border border-teal-200 text-xs space-y-2">
              <span className="font-bold text-teal-950 block text-sm">{selectedSession.competition_name_english}</span>
              <div className="grid grid-cols-2 gap-2 text-teal-900 pt-1">
                <div>Venue: {selectedSession.venue_name}</div>
                <div>Net Active: {formatDuration(selectedSession.net_active_seconds)}</div>
              </div>
            </div>
          )}

          {actionMessage && (
            <div className={`p-3 rounded-lg text-xs font-medium ${actionMessage.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
              {actionMessage.text}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" disabled={isPending} onClick={() => setActiveModal(null)}>
              Cancel
            </Button>
            <Button variant="default" size="sm" disabled={isPending} onClick={handleComplete} className="bg-teal-600 hover:bg-teal-700 text-white font-semibold">
              {isPending ? "Completing..." : "Yes, Mark Completed"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 5. CANCEL MODAL */}
      <Dialog open={activeModal === "CANCEL"} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <AlertOctagon className="h-5 w-5 text-red-600" />
              Cancel Competition Session
            </DialogTitle>
            <DialogDescription className="text-slate-500 text-xs">
              Cancellation is permanent. All participant registrations and IDs are preserved. A cancellation reason is mandatory.
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <div className="space-y-3">
              <div className="bg-red-50 p-3 rounded-lg border border-red-200 text-xs">
                <span className="font-bold text-red-950 block">{selectedSession.competition_name_english}</span>
                <span className="text-red-700">{selectedSession.venue_name} • Day {selectedSession.event_day}</span>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Cancellation Reason (Mandatory) <span className="text-red-500">*</span>
                </label>
                <Textarea
                  placeholder="Detailed reason for cancellation..."
                  value={cancelReason}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCancelReason(e.target.value)}
                  className="text-xs min-h-[80px]"
                />
              </div>
            </div>
          )}

          {actionMessage && (
            <div className={`p-3 rounded-lg text-xs font-medium ${actionMessage.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
              {actionMessage.text}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" disabled={isPending} onClick={() => setActiveModal(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" disabled={isPending || cancelReason.trim().length < 5} onClick={handleCancel} className="bg-red-600 hover:bg-red-700 text-white font-semibold">
              {isPending ? "Cancelling..." : "Confirm Cancellation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 6. RESCHEDULE MODAL */}
      <Dialog open={activeModal === "RESCHEDULE"} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <Calendar className="h-5 w-5 text-indigo-600" />
              Reschedule Competition Session
            </DialogTitle>
            <DialogDescription className="text-slate-500 text-xs">
              Updates the schedule through Phase 8 conflict validation, recalculates Phase 9 registration cutoffs, and preserves all registrations.
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-lg border">
                <span className="font-bold text-slate-900 block">{selectedSession.competition_name_english}</span>
                <span className="text-slate-500">Currently: Day {selectedSession.event_day} ({selectedSession.scheduled_start_time} - {selectedSession.scheduled_end_time}) at {selectedSession.venue_name}</span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Event Day</label>
                  <select
                    value={rescheduleData.day}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, day: e.target.value as "1" | "2" | "3" })}
                    className="w-full text-xs bg-slate-50 border rounded p-1.5"
                  >
                    <option value="1">Day 1 (17 Dec)</option>
                    <option value="2">Day 2 (18 Dec)</option>
                    <option value="3">Day 3 (19 Dec)</option>
                  </select>
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Start Time</label>
                  <Input
                    type="time"
                    value={rescheduleData.startTime}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, startTime: e.target.value })}
                    className="text-xs h-8"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">End Time</label>
                  <Input
                    type="time"
                    value={rescheduleData.endTime}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, endTime: e.target.value })}
                    className="text-xs h-8"
                  />
                </div>
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">Target Venue</label>
                <select
                  value={rescheduleData.venueId}
                  onChange={(e) => setRescheduleData({ ...rescheduleData, venueId: e.target.value })}
                  className="w-full text-xs bg-slate-50 border rounded p-1.5"
                >
                  {venues.map((v) => (
                    <option key={v.id} value={v.id}>{v.venue_name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">
                  Reason for Rescheduling (Mandatory) <span className="text-red-500">*</span>
                </label>
                <Textarea
                  placeholder="e.g. Stage lighting adjustment, delayed prior contest..."
                  value={rescheduleData.reason}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setRescheduleData({ ...rescheduleData, reason: e.target.value })}
                  className="text-xs min-h-[60px]"
                />
              </div>
            </div>
          )}

          {actionMessage && (
            <div className={`p-3 rounded-lg text-xs font-medium ${actionMessage.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
              {actionMessage.text}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" disabled={isPending} onClick={() => setActiveModal(null)}>
              Cancel
            </Button>
            <Button variant="default" size="sm" disabled={isPending || rescheduleData.reason.trim().length < 5} onClick={handleReschedule} className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
              {isPending ? "Rescheduling..." : "Save Reschedule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 7. EVENT STATUS CHANGE MODAL */}
      <Dialog open={activeModal === "CORRECTION"} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900 text-base font-bold">
              <Flame className="h-5 w-5 text-emerald-600" />
              Change Event Status
            </DialogTitle>
            <DialogDescription className="text-slate-500 text-xs">
              Quickly update the live status of this competition. Select the new status below and apply.
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <div className="space-y-4 text-xs py-1">
              <div className="bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-200/80 space-y-1">
                <span className="font-bold text-slate-900 block text-sm">
                  {selectedSession.competition_name_english}
                </span>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span>Current Execution Status:</span>
                  <span className="font-bold text-emerald-900 bg-emerald-100/90 px-2 py-0.5 rounded-md border border-emerald-200">
                    {selectedSession.status}
                  </span>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1.5 text-xs uppercase tracking-wider">
                  Select New Status:
                </label>
                <select
                  value={correctionTarget}
                  onChange={(e) => setCorrectionTarget(e.target.value as CompetitionExecutionStatus)}
                  className="w-full text-xs font-semibold bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 shadow-xs focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  <option value="SCHEDULED">SCHEDULED (Scheduled to Run)</option>
                  <option value="REGISTRATION_OPEN">REGISTRATION_OPEN (Open for Registrations)</option>
                  <option value="CLOSING_SOON">CLOSING_SOON (Cutoff Imminent)</option>
                  <option value="REGISTRATION_CLOSED">REGISTRATION_CLOSED (Registration Closed)</option>
                  <option value="STARTING_SOON">STARTING_SOON (Starting in Venue Soon)</option>
                  <option value="LIVE">LIVE (Currently On Stage)</option>
                  <option value="PAUSED">PAUSED (Break / Intermission)</option>
                  <option value="COMPLETED">COMPLETED (Event Finished)</option>
                  <option value="CANCELLED">CANCELLED (Cancelled)</option>
                  <option value="NOT_SCHEDULED">NOT_SCHEDULED (Not Scheduled)</option>
                </select>
              </div>
            </div>
          )}

          {actionMessage && (
            <div className={`p-3 rounded-lg text-xs font-medium ${actionMessage.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
              {actionMessage.text}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" disabled={isPending} onClick={() => setActiveModal(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={handleCorrection}
              className="bg-[#426C5B] hover:bg-[#325245] text-white font-bold px-4"
            >
              {isPending ? "Updating Status..." : "Apply Status Change"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
