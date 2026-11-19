"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Clock,
  Radio,
  Calendar,
  Maximize2,
  Minimize2,
  AlertTriangle,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Building,
  Volume2,
  Info,
  Sparkles,
  ArrowRight,
  Lock,
  Hourglass,
  Layers,
  Flame,
  CheckCircle2,
} from "lucide-react";
import {
  PublicDisplayPayload,
  PublicLiveCompetition,
  PublicUpcomingCompetition,
  PublicVenueStatus,
  PublicScheduleEntry,
  LiveAnnouncement,
} from "@/types/display";
import { LiveStatusBadge } from "@/components/live/live-status-badge";
import { formatDuration } from "@/lib/live/store";

interface UnifiedLiveDisplayViewProps {
  initialData: PublicDisplayPayload;
}

export function UnifiedLiveDisplayView({ initialData }: UnifiedLiveDisplayViewProps) {
  const [data, setData] = useState<PublicDisplayPayload>(initialData);
  const [selectedDay, setSelectedDay] = useState<1 | 2 | 3>(
    initialData.settings?.active_event_day || 1
  );
  const [currentTimeIST, setCurrentTimeIST] = useState<string>("");
  const [currentDateIST, setCurrentDateIST] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<"connected" | "reconnecting">("connected");
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  // Schedule Pagination & Rotation (Section C ONLY)
  const [schedulePage, setSchedulePage] = useState(0);
  const [isRotationPaused, setIsRotationPaused] = useState(false);
  const [rotationProgress, setRotationProgress] = useState(0);
  const PAGE_SIZE = 5;

  // Announcements cycling
  const [activeAnnouncementIdx, setActiveAnnouncementIdx] = useState(0);

  // Live timer tick increments
  const [liveDurations, setLiveDurations] = useState<Record<string, number>>({});

  const rotationTimerRef = useRef<NodeJS.Timeout | null>(null);

  // ----------------------------------------------------------------------------
  // 1. Live Clock & Dynamic Durations Interval (Every 1 second)
  // ----------------------------------------------------------------------------
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeIST(
        now.toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
      setCurrentDateIST(
        now.toLocaleDateString("en-IN", {
          timeZone: "Asia/Kolkata",
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      );

      // Increment net seconds for live contests
      setLiveDurations((prev) => {
        const next: Record<string, number> = { ...prev };
        data.liveCompetitions.forEach((c) => {
          if (c.status === "LIVE") {
            next[c.schedule_id] = (next[c.schedule_id] ?? c.net_active_seconds) + 1;
          } else {
            next[c.schedule_id] = c.net_active_seconds;
          }
        });
        return next;
      });
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [data.liveCompetitions]);

  // ----------------------------------------------------------------------------
  // 2. Schedule Auto-Rotation Engine (ONLY Section C rotates)
  // ----------------------------------------------------------------------------
  const filteredSchedule = data.schedule;
  const totalSchedulePages = Math.max(1, Math.ceil(filteredSchedule.length / PAGE_SIZE));
  const rotationSeconds = data.settings?.schedule_rotation_seconds || 20;

  useEffect(() => {
    if (totalSchedulePages <= 1 || isRotationPaused) {
      setRotationProgress(0);
      return;
    }

    const stepMs = 200;
    const increment = (stepMs / (rotationSeconds * 1000)) * 100;

    const timer = setInterval(() => {
      setRotationProgress((prev) => {
        if (prev >= 100) {
          setSchedulePage((p) => (p + 1) % totalSchedulePages);
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);

    return () => clearInterval(timer);
  }, [totalSchedulePages, isRotationPaused, rotationSeconds]);

  // Announcements cycler (every 8 seconds)
  useEffect(() => {
    if (!data.announcements || data.announcements.length <= 1) return;
    const interval = setInterval(() => {
      setActiveAnnouncementIdx((prev) => (prev + 1) % data.announcements.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [data.announcements]);

  // ----------------------------------------------------------------------------
  // 3. Fallback Periodic Data Refresh & Day Switching
  // ----------------------------------------------------------------------------
  const fetchData = useCallback(
    async (day: 1 | 2 | 3, showLoader = false) => {
      try {
        const res = await fetch(`/api/display/live-data?day=${day}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("HTTP error " + res.status);
        const payload: PublicDisplayPayload = await res.json();
        setData(payload);
        setConnectionStatus("connected");
        const syncTime = new Date().toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
        setLastSyncTime(syncTime);
      } catch (err) {
        console.warn("Live display background refresh warning:", err);
        setConnectionStatus("reconnecting");
      }
    },
    []
  );

  useEffect(() => {
    // Poll every 4 seconds for instant live reflection
    const interval = setInterval(() => {
      fetchData(selectedDay);
    }, 4000);
    return () => clearInterval(interval);
  }, [selectedDay, fetchData]);

  const handleSelectDay = (day: 1 | 2 | 3) => {
    setSelectedDay(day);
    setSchedulePage(0);
    setRotationProgress(0);
    fetchData(day, true);
  };

  // ----------------------------------------------------------------------------
  // 4. Fullscreen Presentation Toggle
  // ----------------------------------------------------------------------------
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.warn("Fullscreen error:", err);
      });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch((err) => {
        console.warn("Exit fullscreen error:", err);
      });
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "f" || e.key === "F") {
        if (!["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) {
          toggleFullscreen();
        }
      }
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // ----------------------------------------------------------------------------
  // 5. Maintenance / Disabled State
  // ----------------------------------------------------------------------------
  if (!data.settings?.is_enabled) {
    return (
      <div className="min-h-screen bg-[#F3F4EF] text-[#29332F] flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="max-w-xl bg-white border border-[#DFE5DC] rounded-3xl p-8 sm:p-12 shadow-lg space-y-6">
          <div className="h-16 w-16 mx-auto rounded-2xl bg-[#E8F0EB] text-[#426C5B] flex items-center justify-center shadow-inner">
            <Radio className="h-8 w-8 animate-pulse" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#426C5B]">
              {data.eventInfo.organization}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#29332F] mt-1">
              {data.eventInfo.nameEnglish}
            </h1>
            <p className="text-sm font-medium text-[#77817B] mt-1">
              {data.eventInfo.nameTelugu} · {data.eventInfo.dates}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#E6EAE5] text-[#526058] text-sm leading-relaxed">
            <p className="font-semibold text-[#29332F] mb-1">Live Display Standby</p>
            <p>{data.settings.maintenance_message}</p>
          </div>
          <div className="flex items-center justify-center gap-2 text-xs text-[#77817B]">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
            <span>Automatic refresh active · Checking broadcast signal every 10 seconds</span>
          </div>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#426C5B] hover:underline"
            >
              Organizer Admin Access &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Active announcement
  const currentAnnouncement =
    data.announcements && data.announcements.length > 0
      ? data.announcements[activeAnnouncementIdx % data.announcements.length]
      : null;

  // Paginated schedule entries for Section C
  const paginatedSchedule = filteredSchedule.slice(
    schedulePage * PAGE_SIZE,
    schedulePage * PAGE_SIZE + PAGE_SIZE
  );

  return (
    <div className="min-h-screen bg-[#F3F4EF] text-[#29332F] flex flex-col font-sans selection:bg-[#426C5B] selection:text-white">
      {/* ==================================================================== */}
      {/* TOP HEADER & LIVE BROADCAST BAR                                      */}
      {/* ==================================================================== */}
      <header className="bg-white border-b border-[#DFE5DC] sticky top-0 z-30 shadow-sm px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="max-w-[1920px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Left: Branding & Event Identity */}
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#E8F0EB] text-[#426C5B] flex items-center justify-center shrink-0 border border-[#C8DACF] shadow-sm">
              <Radio className="h-6 w-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#426C5B]">
                  {data.eventInfo.organization}
                </span>
                <span className="text-gray-300">·</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white bg-rose-600 px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
                  <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
                  Live LED Board
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#29332F] flex items-center gap-2">
                <span>{data.eventInfo.nameEnglish}</span>
                <span className="text-sm font-semibold text-[#426C5B] hidden sm:inline">
                  ({data.eventInfo.nameTelugu})
                </span>
              </h1>
            </div>
          </div>

          {/* Center: Event Day Switcher */}
          <div className="flex items-center gap-1.5 bg-[#F4F6F2] p-1 rounded-2xl border border-[#DFE5DC] self-start lg:self-auto">
            {([1, 2, 3] as const).map((dayNum) => {
              const dates = { 1: "17 Dec", 2: "18 Dec", 3: "19 Dec" };
              const isSelected = selectedDay === dayNum;
              return (
                <button
                  key={dayNum}
                  onClick={() => handleSelectDay(dayNum)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-[#426C5B] text-white shadow-sm"
                      : "text-[#526058] hover:bg-white hover:text-[#29332F]"
                  }`}
                >
                  <Calendar className="h-3 w-3" />
                  <span>Day {dayNum}</span>
                  <span className={`text-[10px] font-normal ${isSelected ? "text-white/80" : "text-gray-400"}`}>
                    ({dates[dayNum]})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right: Realtime Clock, Connection & Controls */}
          <div className="flex items-center gap-3.5 self-end lg:self-auto">
            {/* Connection Status Pill */}
            <div
              className={`hidden md:inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                connectionStatus === "connected"
                  ? "bg-[#E8F0EB] text-[#2A5243] border-[#C2D8CB]"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
              title={lastSyncTime ? `Last updated: ${lastSyncTime} IST` : "Live server sync active"}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  connectionStatus === "connected"
                    ? "bg-[#2A5243] animate-pulse"
                    : "bg-amber-600 animate-ping"
                }`}
              />
              <span>{connectionStatus === "connected" ? "LIVE SYNC" : "RECONNECTING"}</span>
            </div>

            {/* High-Visibility Digital Clock */}
            <div className="text-right">
              <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-[#426C5B] leading-none">
                {currentTimeIST || "--:--:--"}
              </div>
              <div className="text-[10px] font-bold text-[#77817B] uppercase tracking-wider flex items-center justify-end gap-1 mt-0.5">
                <Clock className="h-2.5 w-2.5" />
                <span>IST · {currentDateIST}</span>
              </div>
            </div>

            {/* Fullscreen Button */}
            <button
              onClick={toggleFullscreen}
              title={isFullscreen ? "Exit Fullscreen (F)" : "Enter Fullscreen Mode (F)"}
              className="p-2 sm:p-2.5 rounded-xl border border-[#DFE5DC] bg-[#FAFBF9] text-[#526058] hover:bg-white hover:text-[#29332F] hover:border-[#CBD5C8] transition-all shadow-sm"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* LIVE ANNOUNCEMENT BANNER TICKER                                      */}
      {/* ==================================================================== */}
      {data.settings?.show_announcements && currentAnnouncement && (
        <div
          className={`border-b px-4 sm:px-6 lg:px-8 py-2.5 transition-colors duration-500 ${
            currentAnnouncement.priority === "URGENT"
              ? "bg-rose-50 border-rose-200 text-rose-900"
              : currentAnnouncement.priority === "IMPORTANT"
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-[#EAF1EC] border-[#CFDFD4] text-[#204033]"
          }`}
        >
          <div className="max-w-[1920px] mx-auto flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <span
                className={`text-[10px] sm:text-xs font-black uppercase px-2 py-0.5 rounded-full shrink-0 tracking-wider inline-flex items-center gap-1 ${
                  currentAnnouncement.priority === "URGENT"
                    ? "bg-rose-600 text-white animate-pulse"
                    : currentAnnouncement.priority === "IMPORTANT"
                    ? "bg-amber-600 text-white"
                    : "bg-[#426C5B] text-white"
                }`}
              >
                <Sparkles className="h-3 w-3" />
                {currentAnnouncement.priority} ANNOUNCEMENT
              </span>
              <span className="font-bold shrink-0 hidden md:inline">
                {currentAnnouncement.title}:
              </span>
              <span className="font-medium truncate leading-tight">
                {currentAnnouncement.message}
              </span>
            </div>
            {data.announcements.length > 1 && (
              <span className="text-[11px] font-bold text-gray-500 shrink-0">
                {activeAnnouncementIdx + 1} of {data.announcements.length}
              </span>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MAIN CONTENT CANVAS (ALL 3 SECTIONS ON ONE PAGE)                     */}
      {/* ==================================================================== */}
      <main className="flex-1 max-w-[1920px] w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8">
        {/* ================================================================== */}
        {/* SECTION A – MAIN LIVE DASHBOARD                                    */}
        {/* ================================================================== */}
        <section aria-labelledby="section-a-heading">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Zone 1: Currently Running Competitions (7 cols) */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="bg-white border border-[#DFE5DC] rounded-3xl p-5 sm:p-6 shadow-sm flex-1 flex flex-col">
                {/* Zone Header */}
                <div className="flex items-center justify-between pb-3.5 border-b border-[#EDF0EB] mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="h-3 w-3 rounded-full bg-rose-600 animate-ping inline-block" />
                    <h2
                      id="section-a-heading"
                      className="text-base sm:text-lg font-black tracking-tight text-[#29332F] flex items-center gap-2"
                    >
                      <span>HAPPENING NOW ON STAGE</span>
                      <span className="text-xs font-bold text-[#426C5B] bg-[#E8F0EB] px-2 py-0.5 rounded-full">
                        Day {selectedDay} Live
                      </span>
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-[#77817B]">
                    {data.liveCompetitions.length} Active{" "}
                    {data.liveCompetitions.length === 1 ? "Session" : "Sessions"}
                  </span>
                </div>

                {/* Zone Content */}
                {data.liveCompetitions.length === 0 ? (
                  <div className="flex-1 min-h-[220px] rounded-2xl bg-[#FAFBF9] border border-dashed border-[#DFE5DC] flex flex-col items-center justify-center p-6 text-center text-[#77817B]">
                    <div className="h-12 w-12 rounded-2xl bg-white border border-[#DFE5DC] flex items-center justify-center text-[#426C5B] mb-2 shadow-sm">
                      <Hourglass className="h-6 w-6" />
                    </div>
                    <p className="font-bold text-[#29332F] text-sm sm:text-base">
                      No active competitions running on stage at this moment.
                    </p>
                    <p className="text-xs text-[#77817B] max-w-md mt-1">
                      Check the Upcoming Competitions queue on the right for scheduled start times and registration alerts.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 flex-1">
                    {data.liveCompetitions.map((comp) => {
                      const currentSecs =
                        liveDurations[comp.schedule_id] ?? comp.net_active_seconds;
                      return (
                        <div
                          key={comp.schedule_id}
                          className={`rounded-2xl border p-4 sm:p-5 transition-all shadow-sm ${
                            comp.status === "PAUSED"
                              ? "bg-amber-50/50 border-amber-200"
                              : "bg-[#FAFBF9] border-[#DFE5DC] hover:border-[#426C5B]/40"
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="space-y-1 flex-1">
                              {/* Venue & Slot metadata */}
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#426C5B] bg-[#E8F0EB] px-2.5 py-0.5 rounded-lg border border-[#C8DACF]">
                                  <Building className="h-3 w-3" />
                                  {comp.venue_name}
                                </span>
                                <span className="text-xs font-bold text-gray-500">
                                  Day {comp.event_day} · {comp.competition_code}
                                </span>
                                <span className="text-xs font-semibold text-gray-400">·</span>
                                <span className="text-xs font-semibold text-gray-600">
                                  {comp.participation_format}
                                </span>
                              </div>

                              {/* Competition Titles (Telugu & English) */}
                              <h3 className="text-lg sm:text-xl font-black text-[#29332F] leading-snug pt-0.5">
                                <span className="text-[#426C5B]">{comp.competition_name_telugu}</span>
                                <span className="text-gray-400 font-normal mx-1.5">—</span>
                                <span>{comp.competition_name_english}</span>
                              </h3>

                              {/* Timings */}
                              <div className="text-xs text-[#637269] flex flex-wrap items-center gap-3 pt-1">
                                <span>
                                  Scheduled:{" "}
                                  <strong className="text-[#29332F]">
                                    {comp.scheduled_start_time}
                                  </strong>
                                </span>
                                {comp.actual_start_at && (
                                  <>
                                    <span className="text-gray-300">·</span>
                                    <span>
                                      Started at:{" "}
                                      <strong className="text-[#29332F]">
                                        {new Date(comp.actual_start_at).toLocaleTimeString("en-IN", {
                                          timeZone: "Asia/Kolkata",
                                          hour: "2-digit",
                                          minute: "2-digit",
                                          hour12: true,
                                        })}
                                      </strong>
                                    </span>
                                  </>
                                )}
                              </div>

                              {/* Pause reason banner if PAUSED */}
                              {comp.status === "PAUSED" && comp.pause_reason && (
                                <div className="mt-2.5 p-2 rounded-xl bg-amber-100/70 border border-amber-300 text-amber-900 text-xs flex items-start gap-2">
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700 mt-0.5" />
                                  <span>
                                    <strong>Temporary Pause:</strong> {comp.pause_reason}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Status Badge & Net Active Performance Timer */}
                            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0 pt-1">
                              <LiveStatusBadge status={comp.status} />

                              <div className="text-right">
                                <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                                  {comp.status === "PAUSED" ? "Time (Paused)" : "Net Active Time"}
                                </div>
                                <div className="text-xl sm:text-2xl font-black font-mono text-[#29332F] tracking-tight">
                                  {formatDuration(currentSecs)}
                                </div>
                                {comp.is_overrun && (
                                  <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded uppercase tracking-wider inline-block">
                                    Slot Overrun
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Zone 2: Upcoming Competitions & Registration Alerts (5 cols) */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="bg-white border border-[#DFE5DC] rounded-3xl p-5 sm:p-6 shadow-sm flex-1 flex flex-col">
                <div className="flex items-center justify-between pb-3.5 border-b border-[#EDF0EB] mb-4">
                  <div className="flex items-center gap-2">
                    <Hourglass className="h-4 w-4 text-[#426C5B]" />
                    <h2 className="text-base sm:text-lg font-black tracking-tight text-[#29332F]">
                      UPCOMING & REGISTRATION ALERTS
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-[#77817B]">
                    Day {selectedDay} Queue
                  </span>
                </div>

                {data.upcomingCompetitions.length === 0 ? (
                  <div className="flex-1 min-h-[220px] rounded-2xl bg-[#FAFBF9] border border-dashed border-[#DFE5DC] flex flex-col items-center justify-center p-6 text-center text-[#77817B]">
                    <CheckCircle2 className="h-8 w-8 text-[#426C5B] mb-2" />
                    <p className="font-bold text-[#29332F] text-sm">
                      No more upcoming competitions scheduled for Day {selectedDay}.
                    </p>
                    <p className="text-xs text-[#77817B] mt-1">
                      All sessions for this day are either in progress or completed.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 flex-1 overflow-y-auto max-h-[460px] pr-1">
                    {data.upcomingCompetitions.map((up) => {
                      const isClosingSoon =
                        up.registration_status === "CLOSING_SOON" ||
                        up.registration_status === "FIVE_MINUTES_LEFT";
                      const isClosed = up.registration_status === "CLOSED";

                      return (
                        <div
                          key={up.schedule_id}
                          className="rounded-2xl border border-[#EDF0EB] bg-[#FAFBF9] p-3.5 hover:bg-white hover:border-[#DFE5DC] transition-all"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5 flex-1 min-w-0">
                              <div className="flex items-center gap-2 text-[11px] font-bold text-[#426C5B]">
                                <span>{up.venue_name}</span>
                                <span className="text-gray-300">·</span>
                                <span className="text-[#29332F]">Starts {up.scheduled_start_time}</span>
                              </div>
                              <h4 className="text-sm font-bold text-[#29332F] truncate">
                                {up.competition_name_telugu} ({up.competition_name_english})
                              </h4>
                              <div className="text-[11px] font-semibold text-[#77817B] flex items-center gap-1.5 pt-0.5">
                                <Clock className="h-3 w-3" />
                                <span>Scheduled Start: {up.scheduled_start_time}</span>
                              </div>
                            </div>

                            {/* Registration Cutoff Alert Badge (Phase 9 Integration) */}
                            <div className="text-right shrink-0 space-y-1">
                              <LiveStatusBadge status={up.status} />

                              <div>
                                {isClosingSoon ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full animate-pulse">
                                    <span className="h-1.5 w-1.5 rounded-full bg-amber-600 animate-ping" />
                                    Reg: Closing Soon
                                  </span>
                                ) : isClosed ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-700 bg-gray-200 px-2 py-0.5 rounded-full">
                                    <Lock className="h-2.5 w-2.5" />
                                    Reg Closed (T-10m)
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2A5243] bg-[#E8F0EB] border border-[#C2D8CB] px-2 py-0.5 rounded-full">
                                    Reg Open
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================== */}
        {/* SECTION B – VENUE-WISE LIVE STATUS                                 */}
        {/* ================================================================== */}
        <section aria-labelledby="section-b-heading" className="bg-white border border-[#DFE5DC] rounded-3xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#EDF0EB] gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <Building className="h-5 w-5 text-[#426C5B]" />
                <h2
                  id="section-b-heading"
                  className="text-base sm:text-lg font-black tracking-tight text-[#29332F]"
                >
                  VENUE-WISE LIVE STATUS
                </h2>
              </div>
              <p className="text-xs text-[#77817B] mt-0.5">
                Stage occupancy and execution status across all registered festival venues for Day {selectedDay}.
              </p>
            </div>
            <span className="text-xs font-bold text-[#426C5B] bg-[#E8F0EB] px-3 py-1 rounded-full self-start sm:self-auto border border-[#C8DACF]">
              {data.venueStatuses.length} {data.venueStatuses.length === 1 ? "Venue" : "Venues"} Configured
            </span>
          </div>

          {/* CRITICAL: Empty state if no venues exist in database */}
          {data.venueStatuses.length === 0 ? (
            <div className="min-h-[160px] rounded-2xl bg-[#FAFBF9] border border-dashed border-[#DFE5DC] flex flex-col items-center justify-center p-6 text-center text-[#77817B] space-y-2">
              <Building className="h-8 w-8 text-[#426C5B]" />
              <p className="font-bold text-[#29332F] text-sm sm:text-base">
                No venues have been created yet.
              </p>
              <p className="text-xs text-[#77817B] max-w-lg">
                Venue coordinators and administrators must define venues through the Venue Management dashboard. No default or invented venue records are inserted.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#E6EAE5] text-[#526058] font-bold text-xs uppercase tracking-wider bg-[#F9FAF8]">
                    <th className="py-3 px-4 rounded-l-xl">Venue Name</th>
                    <th className="py-3 px-4">Currently Running Competition</th>
                    <th className="py-3 px-4">Next Competition</th>
                    <th className="py-3 px-4">Scheduled Time</th>
                    <th className="py-3 px-4 text-right rounded-r-xl">Current Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF0EB]">
                  {data.venueStatuses.map((v) => {
                    const isLive = v.status === "LIVE";
                    const isPaused = v.status === "PAUSED";
                    const isUpcoming = v.status === "UPCOMING";

                    return (
                      <tr
                        key={v.venue_id}
                        className={`hover:bg-[#FAFBF9] transition-colors ${
                          isLive
                            ? "bg-rose-50/20"
                            : isPaused
                            ? "bg-amber-50/20"
                            : ""
                        }`}
                      >
                        {/* 1. Venue Name */}
                        <td className="py-3.5 px-4">
                          <div className="font-extrabold text-[#29332F] text-sm sm:text-base flex items-center gap-1.5">
                            <Building className="h-4 w-4 text-[#426C5B] shrink-0" />
                            <span>{v.venue_name}</span>
                          </div>
                          <div className="text-[11px] font-semibold text-[#77817B] mt-0.5">
                            {v.venue_code}
                          </div>
                        </td>

                        {/* 2. Currently Running Competition */}
                        <td className="py-3.5 px-4 font-semibold text-[#29332F]">
                          {isLive || isPaused ? (
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2 w-2 rounded-full shrink-0 ${
                                  isLive ? "bg-rose-600 animate-ping" : "bg-amber-500 animate-pulse"
                                }`}
                              />
                              <span className="font-bold text-[#426C5B] text-sm">
                                {v.current_competition}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400 font-normal">
                              {v.current_competition}
                            </span>
                          )}
                          {v.activity_note && (
                            <div className="text-[11px] text-[#77817B] font-normal mt-0.5">
                              {v.activity_note}
                            </div>
                          )}
                        </td>

                        {/* 3. Next Competition */}
                        <td className="py-3.5 px-4 font-medium text-[#526058]">
                          {v.next_competition}
                        </td>

                        {/* 4. Scheduled Time */}
                        <td className="py-3.5 px-4 font-mono font-bold text-xs text-[#29332F]">
                          {v.scheduled_time}
                        </td>

                        {/* 5. Current Status Badge */}
                        <td className="py-3.5 px-4 text-right">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider ${
                              v.status === "LIVE"
                                ? "bg-rose-600 text-white shadow-sm animate-pulse"
                                : v.status === "PAUSED"
                                ? "bg-amber-100 text-amber-900 border border-amber-300"
                                : v.status === "UPCOMING"
                                ? "bg-indigo-100 text-indigo-900 border border-indigo-200"
                                : v.status === "COMPLETED"
                                ? "bg-emerald-100 text-emerald-900"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {v.status === "LIVE" && <Radio className="h-3 w-3" />}
                            {v.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ================================================================== */}
        {/* SECTION C – FULL COMPETITION SCHEDULE (WITH AUTO-ROTATION)          */}
        {/* ================================================================== */}
        <section aria-labelledby="section-c-heading" className="bg-white border border-[#DFE5DC] rounded-3xl p-5 sm:p-6 shadow-sm">
          {/* Header & Rotation Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#EDF0EB] gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-[#426C5B]" />
                <h2
                  id="section-c-heading"
                  className="text-base sm:text-lg font-black tracking-tight text-[#29332F]"
                >
                  FULL COMPETITION SCHEDULE · DAY {selectedDay}
                </h2>
              </div>
              <p className="text-xs text-[#77817B] mt-0.5">
                Complete chronological timetable ({filteredSchedule.length} total sessions). Automatically rotates pages every {rotationSeconds}s.
              </p>
            </div>

            {/* Pagination Controls & Auto-Rotation Status */}
            <div className="flex items-center gap-3 self-end md:self-auto">
              {totalSchedulePages > 1 && (
                <>
                  {/* Page indicator pill */}
                  <span className="text-xs font-bold text-[#526058] bg-[#F4F6F2] px-3 py-1.5 rounded-xl border border-[#DFE5DC]">
                    Page {schedulePage + 1} of {totalSchedulePages}
                  </span>

                  {/* Manual Prev/Next Buttons */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setSchedulePage((p) => (p === 0 ? totalSchedulePages - 1 : p - 1));
                        setRotationProgress(0);
                      }}
                      className="p-1.5 rounded-xl border border-[#DFE5DC] bg-[#FAFBF9] text-[#526058] hover:bg-white hover:text-[#29332F] transition-all"
                      title="Previous Page"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        setSchedulePage((p) => (p + 1) % totalSchedulePages);
                        setRotationProgress(0);
                      }}
                      className="p-1.5 rounded-xl border border-[#DFE5DC] bg-[#FAFBF9] text-[#526058] hover:bg-white hover:text-[#29332F] transition-all"
                      title="Next Page"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Play/Pause Rotation Toggle */}
                  <button
                    onClick={() => setIsRotationPaused(!isRotationPaused)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
                      isRotationPaused
                        ? "bg-amber-100 text-amber-900 border-amber-300"
                        : "bg-[#E8F0EB] text-[#2A5243] border-[#C2D8CB]"
                    }`}
                    title={isRotationPaused ? "Resume Automatic Rotation" : "Pause Automatic Rotation"}
                  >
                    {isRotationPaused ? (
                      <>
                        <Play className="h-3 w-3" />
                        <span>Paused</span>
                      </>
                    ) : (
                      <>
                        <Pause className="h-3 w-3" />
                        <span>Auto-Rotating</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Progress Bar for Rotation (smooth visual cue) */}
          {totalSchedulePages > 1 && !isRotationPaused && (
            <div className="w-full bg-[#EDF0EB] h-1 rounded-full overflow-hidden mb-4">
              <div
                className="bg-[#426C5B] h-full transition-all duration-200 ease-linear"
                style={{ width: `${rotationProgress}%` }}
              />
            </div>
          )}

          {/* Schedule Table */}
          {filteredSchedule.length === 0 ? (
            <div className="min-h-[160px] rounded-2xl bg-[#FAFBF9] border border-dashed border-[#DFE5DC] flex flex-col items-center justify-center p-6 text-center text-[#77817B]">
              <Calendar className="h-8 w-8 text-[#426C5B] mb-2" />
              <p className="font-bold text-[#29332F] text-sm sm:text-base">
                No competitions scheduled for this day.
              </p>
              <p className="text-xs text-[#77817B] mt-1">
                Select another event day from the top bar to inspect scheduled sessions.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#E6EAE5] text-[#526058] font-bold text-xs uppercase tracking-wider bg-[#F9FAF8]">
                    <th className="py-3 px-4 rounded-l-xl">Time Slot</th>
                    <th className="py-3 px-4">Competition Name</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Venue</th>
                    <th className="py-3 px-4">Registration</th>
                    <th className="py-3 px-4 text-right rounded-r-xl">Execution Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF0EB]">
                  {paginatedSchedule.map((entry) => {
                    const isLive = entry.execution_status === "LIVE";
                    const isPaused = entry.execution_status === "PAUSED";

                    return (
                      <tr
                        key={entry.schedule_id}
                        className={`hover:bg-[#FAFBF9] transition-all duration-300 ${
                          isLive
                            ? "bg-rose-50/25"
                            : isPaused
                            ? "bg-amber-50/25"
                            : ""
                        }`}
                      >
                        {/* Time Slot */}
                        <td className="py-3.5 px-4 font-mono font-bold text-[#29332F] text-xs sm:text-sm whitespace-nowrap">
                          {entry.scheduled_start_time} - {entry.scheduled_end_time}
                        </td>

                        {/* Competition Name (Telugu & English) */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-[#29332F] text-sm">
                            <span className="text-[#426C5B]">{entry.competition_name_telugu}</span>
                            <span className="text-gray-400 font-normal mx-1">·</span>
                            <span>{entry.competition_name_english}</span>
                          </div>
                          <div className="text-[11px] text-[#77817B] flex items-center gap-1.5 mt-0.5">
                            <span className="font-medium">{entry.schedule_code}</span>
                            <span>·</span>
                            <span>{entry.participation_format}</span>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="py-3.5 px-4 text-xs font-semibold text-[#526058]">
                          {entry.category}
                        </td>

                        {/* Venue */}
                        <td className="py-3.5 px-4 text-xs font-bold text-[#29332F]">
                          {entry.venue_name}
                        </td>

                        {/* Registration Status (Phase 9) */}
                        <td className="py-3.5 px-4">
                          {entry.registration_status === "OPEN" ? (
                            <span className="text-[11px] font-bold text-[#2A5243] bg-[#E8F0EB] px-2.5 py-0.5 rounded-full border border-[#C2D8CB]">
                              Open
                            </span>
                          ) : entry.registration_status === "CLOSING_SOON" ||
                            entry.registration_status === "FIVE_MINUTES_LEFT" ? (
                            <span className="text-[11px] font-extrabold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300 animate-pulse">
                              Closing Soon
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold text-gray-600 bg-gray-100 px-2.5 py-0.5 rounded-full">
                              Closed
                            </span>
                          )}
                        </td>

                        {/* Execution Status (Phase 12) */}
                        <td className="py-3.5 px-4 text-right">
                          <LiveStatusBadge status={entry.execution_status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* ==================================================================== */}
      {/* PUBLIC FOOTER & PRIVACY SHIELD                                       */}
      {/* ==================================================================== */}
      <footer className="border-t border-[#DFE5DC] bg-white px-4 sm:px-6 lg:px-8 py-4 mt-8">
        <div className="max-w-[1920px] mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-[#77817B]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#426C5B] shrink-0" />
            <span className="font-medium">
              <strong>Privacy Protection Active:</strong> Personal student names, phones, and institutional records are strictly isolated from public broadcast screens.
            </span>
          </div>

          <div className="flex items-center gap-3 font-semibold">
            <span>{data.eventInfo.organization}</span>
            <span className="text-gray-300">·</span>
            <span>{data.eventInfo.website}</span>
            <span className="text-gray-300">·</span>
            <span>{data.eventInfo.contactPhone}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
