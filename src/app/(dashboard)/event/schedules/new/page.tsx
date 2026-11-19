"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Clock,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  ShieldAlert,
  ShieldCheck,
  Info,
  Save,
  HelpCircle,
  Users,
} from "lucide-react";
import {
  ScheduleSession,
  ConflictDetectionResult,
} from "@/types/schedule";
import { Competition, Venue } from "@/types/competition";
import { getCompetitionsAction, getVenuesAction } from "@/lib/competitions/actions";
import {
  detectScheduleConflictsAction,
  createScheduleAction,
} from "@/lib/schedules/actions";
import { toast } from "@/lib/toast";

export default function NewScheduleSlotPage() {
  const router = useRouter();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(true);

  // Form State
  const [competitionId, setCompetitionId] = useState("");
  const [venueId, setVenueId] = useState("");
  const [eventDay, setEventDay] = useState<1 | 2 | 3>(1);
  const [session, setSession] = useState<ScheduleSession>("MORNING");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("11:00");
  const [bufferMinutes, setBufferMinutes] = useState(15);
  const [stageNotes, setStageNotes] = useState("");

  // Conflict Checking State
  const [isCheckingConflicts, setIsCheckingConflicts] = useState(false);
  const [conflictResult, setConflictResult] = useState<ConflictDetectionResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load Competitions and Venues
  useEffect(() => {
    async function loadMetadata() {
      setIsLoadingMetadata(true);
      try {
        const [compRes, venRes] = await Promise.all([
          getCompetitionsAction({ is_active: true }),
          getVenuesAction({ venue_status: "ACTIVE" }),
        ]);

        if (compRes.success && compRes.competitions) {
          setCompetitions(compRes.competitions);
          if (compRes.competitions.length > 0) {
            setCompetitionId(compRes.competitions[0].id);
          }
        }

        if (venRes.success && venRes.venues) {
          setVenues(venRes.venues);
          if (venRes.venues.length > 0) {
            setVenueId(venRes.venues[0].id);
          }
        }
      } catch (err) {
        toast.error("Failed to load active competitions or venues.");
      } finally {
        setIsLoadingMetadata(false);
      }
    }
    loadMetadata();
  }, []);

  // Live Conflict Detection when venue, day, start_time, end_time, or competitionId changes
  useEffect(() => {
    if (!venueId || !competitionId || !startTime || !endTime) return;

    let isCancelled = false;
    async function checkConflicts() {
      setIsCheckingConflicts(true);
      try {
        const res = await detectScheduleConflictsAction({
          venue_id: venueId,
          event_day: eventDay,
          start_time: startTime,
          end_time: endTime,
          competition_id: competitionId,
        });

        if (!isCancelled && res.success && res.result) {
          setConflictResult(res.result);
        }
      } catch (err) {
        console.error("Conflict check error:", err);
      } finally {
        if (!isCancelled) setIsCheckingConflicts(false);
      }
    }

    const timer = setTimeout(() => {
      checkConflicts();
    }, 250);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [venueId, competitionId, eventDay, startTime, endTime]);

  // Derived calculations
  const calculateCutoffTime = (timeStr: string) => {
    const [h, m] = timeStr.split(":").map(Number);
    if (isNaN(h) || isNaN(m)) return "08:50";
    let totalMinutes = h * 60 + m - 10;
    if (totalMinutes < 0) totalMinutes += 24 * 60;
    const cutH = Math.floor(totalMinutes / 60)
      .toString()
      .padStart(2, "0");
    const cutM = (totalMinutes % 60).toString().padStart(2, "0");
    return `${cutH}:${cutM}`;
  };

  const calculateReportingTime = (timeStr: string) => {
    const [h, m] = timeStr.split(":").map(Number);
    if (isNaN(h) || isNaN(m)) return "08:30";
    let totalMinutes = h * 60 + m - 30;
    if (totalMinutes < 0) totalMinutes += 24 * 60;
    const repH = Math.floor(totalMinutes / 60)
      .toString()
      .padStart(2, "0");
    const repM = (totalMinutes % 60).toString().padStart(2, "0");
    return `${repH}:${repM}`;
  };

  const calculateDuration = () => {
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return 120;
    const diff = (eh * 60 + em) - (sh * 60 + sm);
    return diff > 0 ? diff : 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!competitionId) {
      toast.error("Please select a competition.");
      return;
    }
    if (!venueId) {
      toast.error("Please select a physical venue.");
      return;
    }

    // Check time ordering
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    if (eh * 60 + em <= sh * 60 + sm) {
      toast.error("End time must be later than start time.");
      return;
    }

    // Blocking conflict check
    if (conflictResult?.hasBlockingErrors) {
      toast.error("Cannot schedule: Venue collision detected! Choose a different time or venue.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createScheduleAction({
        competition_id: competitionId,
        venue_id: venueId,
        event_day: eventDay,
        session,
        start_time: startTime,
        end_time: endTime,
        expected_duration_minutes: calculateDuration(),
        buffer_minutes: Number(bufferMinutes),
        stage_manager_notes: stageNotes.trim() || null,
      });

      if (res.success && res.schedule) {
        toast.success(`Schedule slot ${res.schedule.slot_code} created successfully!`);
        router.push("/event/schedules");
      } else {
        toast.error(res.error || "Failed to create schedule slot.");
      }
    } catch (err) {
      toast.error("An unexpected error occurred while creating schedule slot.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCompetition = competitions.find((c) => c.id === competitionId);
  const selectedVenue = venues.find((v) => v.id === venueId);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header & Breadcrumb */}
      <div>
        <Link
          href="/event/schedules"
          className="inline-flex items-center gap-1.5 text-xs text-[#52635B] hover:text-[#426C5B] transition-colors mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Master Schedules
        </Link>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#426C5B] mb-1">
          <span className="inline-block w-2 h-2 rounded-full bg-[#426C5B]"></span>
          Phase 8 • Multi-Venue Conflict Prevention
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1F2923]">
          Schedule Competition Slot
        </h1>
        <p className="text-sm text-[#52635B]">
          Assign an official competition to a physical venue with automatic interval collision detection
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Select Competition & Day */}
        <div className="bg-white rounded-xl border border-[#E2E8E4] p-5 space-y-4 shadow-xs">
          <h2 className="text-sm font-bold text-[#1F2923] flex items-center gap-2 border-b border-[#F0F4F2] pb-3">
            <CalendarDays className="w-4 h-4 text-[#426C5B]" />
            1. Competition & Event Day Selection
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Competition Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-[#1F2923] mb-1">
                Competition <span className="text-rose-500">*</span>
              </label>
              {isLoadingMetadata ? (
                <div className="h-9 bg-gray-100 rounded-lg animate-pulse"></div>
              ) : (
                <select
                  value={competitionId}
                  onChange={(e) => setCompetitionId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
                  required
                >
                  {competitions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.competition_code} - {c.name_english} ({c.name_telugu}) [{c.participation_format}]
                    </option>
                  ))}
                </select>
              )}
              {selectedCompetition && (
                <p className="text-[11px] text-[#52635B] mt-1">
                  Format: <strong>{selectedCompetition.participation_format}</strong> • Category: {selectedCompetition.eligible_categories.join(", ")}
                </p>
              )}
            </div>

            {/* Event Day */}
            <div>
              <label className="block text-xs font-semibold text-[#1F2923] mb-1">
                Event Day <span className="text-rose-500">*</span>
              </label>
              <select
                value={eventDay}
                onChange={(e) => setEventDay(Number(e.target.value) as 1 | 2 | 3)}
                className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
                required
              >
                <option value={1}>Day 1 — 17 December 2026 (Thursday) • ప్రారంభ దినం</option>
                <option value={2}>Day 2 — 18 December 2026 (Friday) • సాహిత్య సంస్కృతి</option>
                <option value={3}>Day 3 — 19 December 2026 (Saturday) • ముగింపు వేడుకలు</option>
              </select>
              <p className="text-[11px] text-[#52635B] mt-1">
                Festival gates open 07:30 daily. Official events run 08:30 to 19:00.
              </p>
            </div>
          </div>
        </div>

        {/* Step 2: Physical Venue & Session */}
        <div className="bg-white rounded-xl border border-[#E2E8E4] p-5 space-y-4 shadow-xs">
          <h2 className="text-sm font-bold text-[#1F2923] flex items-center gap-2 border-b border-[#F0F4F2] pb-3">
            <MapPin className="w-4 h-4 text-[#426C5B]" />
            2. Venue Allocation & Session
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Venue Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-[#1F2923] mb-1">
                Physical Custom Venue <span className="text-rose-500">*</span>
              </label>
              {isLoadingMetadata ? (
                <div className="h-9 bg-gray-100 rounded-lg animate-pulse"></div>
              ) : (
                <select
                  value={venueId}
                  onChange={(e) => setVenueId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
                  required
                >
                  {venues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.venue_code} - {v.venue_name} ({v.venue_type})
                    </option>
                  ))}
                </select>
              )}
              {selectedVenue && (
                <p className="text-[11px] text-[#52635B] mt-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#829B91]" />
                  {selectedVenue.venue_location || "Campus Grounds"} • {selectedVenue.venue_type}
                </p>
              )}
            </div>

            {/* Session Selection */}
            <div>
              <label className="block text-xs font-semibold text-[#1F2923] mb-1">
                Festival Session <span className="text-rose-500">*</span>
              </label>
              <select
                value={session}
                onChange={(e) => setSession(e.target.value as ScheduleSession)}
                className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
                required
              >
                <option value="MORNING">Morning Session (08:30 - 12:30)</option>
                <option value="AFTERNOON">Afternoon Session (13:00 - 16:30)</option>
                <option value="EVENING">Evening Session (17:00 - 20:30)</option>
              </select>
              <p className="text-[11px] text-[#52635B] mt-1">
                Sessions categorize the official event timetable slots.
              </p>
            </div>
          </div>
        </div>

        {/* Step 3: Timings, Buffer & Cutoff Windows */}
        <div className="bg-white rounded-xl border border-[#E2E8E4] p-5 space-y-4 shadow-xs">
          <h2 className="text-sm font-bold text-[#1F2923] flex items-center gap-2 border-b border-[#F0F4F2] pb-3">
            <Clock className="w-4 h-4 text-[#426C5B]" />
            3. Chronological Time Interval & Operational Windows
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1F2923] mb-1">
                Start Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs font-mono text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2923] mb-1">
                End Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs font-mono text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2923] mb-1">
                Buffer Time (Mins)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={bufferMinutes}
                onChange={(e) => setBufferMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2923] mb-1">
                Total Duration
              </label>
              <div className="px-3 py-2 bg-[#F0F4F2] rounded-lg text-xs font-mono text-[#426C5B] font-semibold border border-[#E2E8E4]">
                {calculateDuration()} minutes
              </div>
            </div>
          </div>

          {/* Computed Cutoff and Reporting Time Badges */}
          <div className="p-3 bg-[#F0F4F2] rounded-lg border border-[#E2E8E4] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 font-mono">
                T-10m Cutoff: {calculateCutoffTime(startTime)}
              </span>
              <span className="text-[11px] text-[#52635B]">
                (Desk spot registration strictly closes)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 font-mono">
                T-30m Reporting: {calculateReportingTime(startTime)}
              </span>
              <span className="text-[11px] text-[#52635B]">
                (Participants assemble backstage)
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F2923] mb-1">
              Stage Manager & Sound Engineering Notes
            </label>
            <textarea
              rows={2}
              value={stageNotes}
              onChange={(e) => setStageNotes(e.target.value)}
              placeholder="e.g. Requires 2 cordless mics, 1 harmonium desk, and podium placement..."
              className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
            />
          </div>
        </div>

        {/* ================= REAL-TIME CONFLICT ENGINE BANNER ================= */}
        <div className="space-y-2">
          {isCheckingConflicts ? (
            <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl flex items-center gap-2 text-xs text-gray-500 animate-pulse">
              <Clock className="w-4 h-4 animate-spin text-[#426C5B]" />
              Running collision detection engine across active venue intervals and participants...
            </div>
          ) : conflictResult?.hasBlockingErrors ? (
            /* BLOCKING VENUE COLLISION */
            <div className="p-4 bg-rose-50 border-2 border-rose-400 rounded-xl space-y-2.5">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center text-rose-700 shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-rose-900">
                    CRITICAL VENUE COLLISION DETECTED — SCHEDULING BLOCKED
                  </h4>
                  <p className="text-xs text-rose-700 mt-0.5">
                    The requested venue is already reserved by another competition during this exact or overlapping time interval.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 pl-11">
                {conflictResult.conflicts
                  .filter((c) => c.severity === "ERROR")
                  .map((c, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-white border border-rose-200 text-xs text-rose-900"
                    >
                      <div className="font-semibold">{c.title}</div>
                      <div className="text-rose-700 text-[11px] mt-0.5">{c.description}</div>
                      <div className="mt-1 font-mono text-[10px] text-rose-800">
                        Overlap Window: <strong>{c.time_overlap}</strong> • Existing Slot:{" "}
                        {c.conflicting_slot_code}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ) : conflictResult?.hasConflicts ? (
            /* NON-BLOCKING WARNING (STUDENT / COORDINATOR OVERLAP) */
            <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl space-y-2">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-800 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-amber-900">
                    Schedule Advisory Warnings ({conflictResult.conflicts.length})
                  </h4>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Physical venue is available, but participants or faculty coordinators have concurrent assignments.
                  </p>
                </div>
              </div>

              <div className="space-y-1 pl-11">
                {conflictResult.conflicts.map((c, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded bg-white border border-amber-200 text-xs text-amber-900"
                  >
                    <span className="font-semibold">{c.title}:</span> {c.description}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* ALL CLEAR */
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-emerald-900">
                    Venue Collision Check Passed
                  </h4>
                  <p className="text-[11px] text-emerald-700">
                    No physical venue overlaps or dual-booking conflicts found for this slot interval.
                  </p>
                </div>
              </div>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                Safe to Schedule
              </span>
            </div>
          )}
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8E4]">
          <Link
            href="/event/schedules"
            className="px-4 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2] transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting || isCheckingConflicts || conflictResult?.hasBlockingErrors}
            className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold shadow transition-colors ${
              conflictResult?.hasBlockingErrors
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-[#426C5B] text-white hover:bg-[#35584A]"
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            {isSubmitting ? "Creating Slot..." : "Confirm & Schedule Slot"}
          </button>
        </div>
      </form>
    </div>
  );
}
