"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  CalendarDays,
  Clock,
  MapPin,
  ArrowLeft,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Save,
  Info,
} from "lucide-react";
import { CompetitionSchedule, ConflictDetectionResult } from "@/types/schedule";
import { Venue } from "@/types/competition";
import { getVenuesAction } from "@/lib/competitions/actions";
import {
  getScheduleByIdAction,
  rescheduleScheduleAction,
  detectScheduleConflictsAction,
} from "@/lib/schedules/actions";
import { toast } from "@/lib/toast";

export default function RescheduleSchedulePage() {
  const params = useParams();
  const router = useRouter();
  const scheduleId = params?.id as string;

  const [schedule, setSchedule] = useState<CompetitionSchedule | null>(null);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form State
  const [targetDay, setTargetDay] = useState<1 | 2 | 3>(1);
  const [targetVenueId, setTargetVenueId] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("11:00");
  const [rescheduleReason, setRescheduleReason] = useState("");

  // Conflict Checking State
  const [isCheckingConflicts, setIsCheckingConflicts] = useState(false);
  const [conflictResult, setConflictResult] = useState<ConflictDetectionResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load schedule and venues
  useEffect(() => {
    async function loadData() {
      if (!scheduleId) return;
      setIsLoading(true);
      try {
        const [schedRes, venRes] = await Promise.all([
          getScheduleByIdAction(scheduleId),
          getVenuesAction({ venue_status: "ACTIVE" }),
        ]);

        if (schedRes.success && "schedule" in schedRes && schedRes.schedule) {
          const s = schedRes.schedule;
          setSchedule(s);
          setTargetDay(s.event_day);
          setTargetVenueId(s.venue_id);
          setStartTime(s.start_time);
          setEndTime(s.end_time);
        } else {
          toast.error("Failed to load schedule.");
        }

        if (venRes.success && venRes.venues) {
          setVenues(venRes.venues);
        }
      } catch (err) {
        toast.error("Failed to load data.");
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [scheduleId]);

  // Live conflict detection on parameters change
  useEffect(() => {
    if (!schedule || !targetVenueId || !startTime || !endTime) return;
    const currentSched = schedule;

    let isCancelled = false;
    async function checkConflicts() {
      setIsCheckingConflicts(true);
      try {
        const res = await detectScheduleConflictsAction({
          venue_id: targetVenueId,
          event_day: targetDay,
          start_time: startTime,
          end_time: endTime,
          competition_id: currentSched.competition_id,
          exclude_slot_id: currentSched.id,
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

    const timer = setTimeout(checkConflicts, 250);
    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [schedule, targetVenueId, targetDay, startTime, endTime]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedule) return;

    if (!rescheduleReason.trim()) {
      toast.error("Please provide an administrative reason for rescheduling.");
      return;
    }

    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    if (eh * 60 + em <= sh * 60 + sm) {
      toast.error("End time must be later than start time.");
      return;
    }

    if (conflictResult?.hasBlockingErrors) {
      toast.error("Cannot reschedule: Venue collision detected! Choose a non-overlapping time or venue.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await rescheduleScheduleAction(schedule.id, {
        event_day: targetDay,
        venue_id: targetVenueId,
        start_time: startTime,
        end_time: endTime,
        reschedule_reason: rescheduleReason.trim(),
      });

      if (res.success && res.schedule) {
        toast.success(`Schedule ${res.schedule.schedule_code} rescheduled successfully! Registration integrity preserved.`);
        router.push(`/event/schedules/${schedule.id}`);
      } else {
        toast.error(res.error || "Failed to reschedule.");
      }
    } catch (err) {
      toast.error("Unexpected error during rescheduling.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 text-center">
        <RefreshCw className="w-8 h-8 animate-spin text-[#426C5B] mx-auto mb-3" />
        <p className="text-sm font-medium text-[#1F2923]">Loading rescheduling console...</p>
      </div>
    );
  }

  if (!schedule) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-[#52635B]">Schedule not found.</p>
        <Link href="/event/schedules" className="text-xs text-[#426C5B] font-semibold mt-2 block">
          Back to Schedules
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div>
        <Link
          href={`/event/schedules/${schedule.id}`}
          className="inline-flex items-center gap-1.5 text-xs text-[#52635B] hover:text-[#426C5B] transition-colors mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Slot Details
        </Link>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#426C5B] mb-1">
          <span className="inline-block w-2 h-2 rounded-full bg-[#426C5B]"></span>
          Phase 8 • Reschedule Competition Slot
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1F2923]">
          Reschedule Slot: {schedule.schedule_code}
        </h1>
        <p className="text-sm text-[#52635B]">
          Update event day, physical venue, or operational time window with continuous registration preservation
        </p>
      </div>

      {/* Critical Preservation Notice */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-900 space-y-1">
          <span className="font-bold">Strict Registration Preservation Guarantee:</span>
          <p>
            Rescheduling will <strong>never</strong> delete, duplicate, or alter participant registrations. Student IDs, Team IDs, and Registration Codes remain permanently connected to the competition master record.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Current vs Target */}
        <div className="bg-white rounded-xl border border-[#E2E8E4] p-5 space-y-4 shadow-xs">
          <h2 className="text-sm font-bold text-[#1F2923] flex items-center gap-2 border-b border-[#F0F4F2] pb-3">
            <CalendarDays className="w-4 h-4 text-[#426C5B]" />
            1. Competition and Event Day Selection
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1F2923] mb-1">Competition</label>
              <div className="p-3 bg-[#F0F4F2] rounded-lg text-xs font-semibold text-[#1F2923] border border-[#E2E8E4]">
                {schedule.competition_code} - {schedule.competition_name_english}
                <span className="block text-[11px] text-[#52635B] font-normal mt-0.5">
                  {schedule.competition_name_telugu}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2923] mb-1">
                Target Event Day <span className="text-rose-500">*</span>
              </label>
              <select
                value={targetDay}
                onChange={(e) => setTargetDay(Number(e.target.value) as 1 | 2 | 3)}
                className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
                required
              >
                <option value={1}>Day 1 — 17 December 2026 (Thursday)</option>
                <option value={2}>Day 2 — 18 December 2026 (Friday)</option>
                <option value={3}>Day 3 — 19 December 2026 (Saturday)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Step 2: Target Custom Venue */}
        <div className="bg-white rounded-xl border border-[#E2E8E4] p-5 space-y-4 shadow-xs">
          <h2 className="text-sm font-bold text-[#1F2923] flex items-center gap-2 border-b border-[#F0F4F2] pb-3">
            <MapPin className="w-4 h-4 text-[#426C5B]" />
            2. Physical Custom Venue Selection
          </h2>

          <div>
            <label className="block text-xs font-semibold text-[#1F2923] mb-1">
              Select Custom Venue <span className="text-rose-500">*</span>
            </label>
            <select
              value={targetVenueId}
              onChange={(e) => setTargetVenueId(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
              required
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.venue_code} - {v.venue_name} ({v.venue_type}) — {v.venue_location || "Campus"}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Step 3: Timings */}
        <div className="bg-white rounded-xl border border-[#E2E8E4] p-5 space-y-4 shadow-xs">
          <h2 className="text-sm font-bold text-[#1F2923] flex items-center gap-2 border-b border-[#F0F4F2] pb-3">
            <Clock className="w-4 h-4 text-[#426C5B]" />
            3. Operational Time Interval
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1F2923] mb-1">
                New Start Time <span className="text-rose-500">*</span>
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
                New End Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs font-mono text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F2923] mb-1">
              Administrative Reason for Rescheduling <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              value={rescheduleReason}
              onChange={(e) => setRescheduleReason(e.target.value)}
              placeholder="e.g. Stage expansion required, sound check adjustment, or auditorium acoustics optimization..."
              className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
              required
            />
          </div>
        </div>

        {/* Conflict Detection Banner */}
        <div>
          {isCheckingConflicts ? (
            <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-500 flex items-center gap-2">
              <Clock className="w-4 h-4 animate-spin text-[#426C5B]" />
              Validating venue interval availability...
            </div>
          ) : conflictResult?.hasBlockingErrors ? (
            <div className="p-4 bg-rose-50 border border-rose-300 rounded-xl text-xs text-rose-900 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-rose-800">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                Venue Collision Detected — Rescheduling Blocked
              </div>
              <p className="text-rose-700">
                The selected venue is already occupied by another competition during this interval.
              </p>
            </div>
          ) : (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Proposed timing is conflict-free and safe to reschedule.
            </div>
          )}
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8E4]">
          <Link
            href={`/event/schedules/${schedule.id}`}
            className="px-4 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting || conflictResult?.hasBlockingErrors}
            className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold shadow transition-colors ${
              conflictResult?.hasBlockingErrors
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-[#426C5B] text-white hover:bg-[#35584A]"
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            {isSubmitting ? "Rescheduling..." : "Confirm Reschedule"}
          </button>
        </div>
      </form>
    </div>
  );
}
