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
  QrCode,
  MapPin,
  Compass,
} from "lucide-react";
import {
  PublicDisplayPayload,
  PublicLiveCompetition,
  PublicUpcomingCompetition,
  PublicCompletedCompetition,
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
  const [manualDayOverride, setManualDayOverride] = useState(false);
  const [currentTimeIST, setCurrentTimeIST] = useState<string>("");
  const [currentDateIST, setCurrentDateIST] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<"connected" | "reconnecting">("connected");
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  // View Mode: "PANELS" (3 Split Panels) vs "SCHEDULE" (Full Competition Schedule)
  const [viewMode, setViewMode] = useState<"PANELS" | "SCHEDULE">("PANELS");
  const [isAutoCycleViews, setIsAutoCycleViews] = useState(false);
  const [autoCycleSeconds] = useState(25);
  const [cycleProgress, setCycleProgress] = useState(0);

  // Schedule & Panel Pagination & Rotation (Zero-scroll)
  const [schedulePage, setSchedulePage] = useState(0);
  const [panelPage, setPanelPage] = useState(0);
  const [isRotationPaused, setIsRotationPaused] = useState(false);
  const [rotationProgress, setRotationProgress] = useState(0);
  const PAGE_SIZE = 6;
  const PANEL_PAGE_SIZE = 3;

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
  // 2. Zero-Scroll Auto-Rotation Engine (Panels & Schedule)
  // ----------------------------------------------------------------------------
  const filteredSchedule = data.schedule;
  const totalSchedulePages = Math.max(1, Math.ceil(filteredSchedule.length / PAGE_SIZE));
  const maxPanelPages = Math.max(
    1,
    Math.ceil(data.liveCompetitions.length / PANEL_PAGE_SIZE),
    Math.ceil((data.completedCompetitions || []).length / PANEL_PAGE_SIZE),
    Math.ceil(data.upcomingCompetitions.length / PANEL_PAGE_SIZE)
  );
  const rotationSeconds = data.settings?.schedule_rotation_seconds || 20;

  useEffect(() => {
    const needsRotation =
      (viewMode === "SCHEDULE" && totalSchedulePages > 1) ||
      (viewMode === "PANELS" && maxPanelPages > 1);

    if (!needsRotation || isRotationPaused) {
      setRotationProgress(0);
      return;
    }

    const stepMs = 200;
    const increment = (stepMs / (rotationSeconds * 1000)) * 100;

    const timer = setInterval(() => {
      setRotationProgress((prev) => {
        if (prev >= 100) {
          setSchedulePage((p) => (p + 1) % totalSchedulePages);
          setPanelPage((p) => (p + 1) % maxPanelPages);
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);

    return () => clearInterval(timer);
  }, [viewMode, totalSchedulePages, maxPanelPages, isRotationPaused, rotationSeconds]);

  // Announcements cycler (every 8 seconds)
  useEffect(() => {
    if (!data.announcements || data.announcements.length <= 1) return;
    const interval = setInterval(() => {
      setActiveAnnouncementIdx((prev) => (prev + 1) % data.announcements.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [data.announcements]);

  // View Auto-Cycle Engine (Alternates between 3 Split Panels and Full Schedule)
  useEffect(() => {
    if (!isAutoCycleViews) {
      setCycleProgress(0);
      return;
    }
    const stepMs = 250;
    const increment = (stepMs / (autoCycleSeconds * 1000)) * 100;

    const timer = setInterval(() => {
      setCycleProgress((prev) => {
        if (prev >= 100) {
          setViewMode((v) => (v === "PANELS" ? "SCHEDULE" : "PANELS"));
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);

    return () => clearInterval(timer);
  }, [isAutoCycleViews, autoCycleSeconds]);

  // ----------------------------------------------------------------------------
  // 3. Fallback Periodic Data Refresh & Day Switching
  // ----------------------------------------------------------------------------
  const fetchData = useCallback(
    async (day?: 1 | 2 | 3) => {
      try {
        const url = day ? `/api/display/live-data?day=${day}` : `/api/display/live-data`;
        const res = await fetch(url, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("HTTP error " + res.status);
        const payload: PublicDisplayPayload = await res.json();
        setData(payload);
        if (!day && payload.settings?.active_event_day) {
          setSelectedDay(payload.settings.active_event_day);
        }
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
      fetchData(manualDayOverride ? selectedDay : undefined);
    }, 4000);
    return () => clearInterval(interval);
  }, [selectedDay, manualDayOverride, fetchData]);

  const handleSelectDay = (day: 1 | 2 | 3) => {
    setManualDayOverride(true);
    setSelectedDay(day);
    setSchedulePage(0);
    setRotationProgress(0);
    fetchData(day);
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
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      } else if (e.key === "1") {
        handleSelectDay(1);
      } else if (e.key === "2") {
        handleSelectDay(2);
      } else if (e.key === "3") {
        handleSelectDay(3);
      } else if (e.key === "v" || e.key === "V" || e.key === "s" || e.key === "S") {
        setViewMode((v) => (v === "PANELS" ? "SCHEDULE" : "PANELS"));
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

  // Paginated schedule entries & non-scrolling panel slices
  const paginatedSchedule = filteredSchedule.slice(
    schedulePage * PAGE_SIZE,
    schedulePage * PAGE_SIZE + PAGE_SIZE
  );

  const livePages = Math.max(1, Math.ceil(data.liveCompetitions.length / PANEL_PAGE_SIZE));
  const liveSlice = data.liveCompetitions.slice(
    (panelPage % livePages) * PANEL_PAGE_SIZE,
    (panelPage % livePages) * PANEL_PAGE_SIZE + PANEL_PAGE_SIZE
  );

  const completedAll = data.completedCompetitions || [];
  const completedPages = Math.max(1, Math.ceil(completedAll.length / PANEL_PAGE_SIZE));
  const completedSlice = completedAll.slice(
    (panelPage % completedPages) * PANEL_PAGE_SIZE,
    (panelPage % completedPages) * PANEL_PAGE_SIZE + PANEL_PAGE_SIZE
  );

  const upcomingPages = Math.max(1, Math.ceil(data.upcomingCompetitions.length / PANEL_PAGE_SIZE));
  const upcomingSlice = data.upcomingCompetitions.slice(
    (panelPage % upcomingPages) * PANEL_PAGE_SIZE,
    (panelPage % upcomingPages) * PANEL_PAGE_SIZE + PANEL_PAGE_SIZE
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

            {/* Mobile QR Poster Link */}
            <Link
              href="/display/qr"
              title="Print Mobile Live QR Code Poster"
              className="p-2 sm:p-2.5 rounded-xl border border-[#DFE5DC] bg-[#FAFBF9] text-[#526058] hover:bg-white hover:text-[#29332F] hover:border-[#CBD5C8] transition-all shadow-xs flex items-center gap-1.5 text-xs font-bold"
            >
              <QrCode className="h-4 w-4 text-[#426C5B]" />
              <span className="hidden md:inline">Mobile QR</span>
            </Link>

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
      {/* DISPLAY VIEW & EVENT DAY SWITCHER TOOLBAR                            */}
      {/* ==================================================================== */}
      <div className="bg-[#FAFBF9] border-b border-[#DFE5DC] px-4 sm:px-6 lg:px-8 py-3 shadow-2xs">
        <div className="max-w-[1920px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Left: View Mode Toggle (3 Split Panels vs Full Schedule) */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-black uppercase tracking-wider text-[#426C5B]">
              DISPLAY VIEW:
            </span>
            <div className="inline-flex rounded-2xl p-1 bg-white border border-[#DFE5DC] shadow-xs">
              <button
                type="button"
                onClick={() => setViewMode("PANELS")}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 ${
                  viewMode === "PANELS"
                    ? "bg-[#426C5B] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${viewMode === "PANELS" ? "bg-rose-400 animate-pulse" : "bg-slate-300"}`} />
                <span>3 Split Panels</span>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${viewMode === "PANELS" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"}`}>
                  Live • Completed • Upcoming
                </span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode("SCHEDULE")}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 ${
                  viewMode === "SCHEDULE"
                    ? "bg-[#426C5B] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Full Competition Schedule</span>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${viewMode === "SCHEDULE" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"}`}>
                  Timetable
                </span>
              </button>
            </div>

            {/* Auto-Cycle Views Toggle */}
            <button
              type="button"
              onClick={() => setIsAutoCycleViews(!isAutoCycleViews)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                isAutoCycleViews
                  ? "bg-amber-100 text-amber-900 border-amber-300 font-extrabold shadow-xs"
                  : "bg-white text-slate-600 border-[#DFE5DC] hover:text-slate-900 hover:bg-slate-50"
              }`}
              title="Automatically alternate between 3 Split Panels and Full Schedule every 25 seconds"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              <span>{isAutoCycleViews ? "Auto-Cycling Views (25s)" : "Auto-Cycle Views"}</span>
            </button>
          </div>

          {/* Right: Event Day Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700">
              EVENT DAY:
            </span>
            <div className="inline-flex rounded-2xl p-1 bg-white border border-[#DFE5DC] shadow-xs">
              {([1, 2, 3] as const).map((dayNum) => {
                const dates = { 1: "17 Dec (Thu)", 2: "18 Dec (Fri)", 3: "19 Dec (Sat)" };
                const isSelected = selectedDay === dayNum;
                return (
                  <button
                    key={dayNum}
                    type="button"
                    onClick={() => handleSelectDay(dayNum)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                      isSelected
                        ? "bg-[#29332F] text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                    }`}
                  >
                    <Calendar className="h-3 w-3" />
                    <span>Day {dayNum}</span>
                    <span className={`text-[10px] font-normal ${isSelected ? "text-amber-300" : "text-gray-400"}`}>
                      ({dates[dayNum]})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Progress bar if Auto-Cycling views */}
        {isAutoCycleViews && (
          <div className="max-w-[1920px] mx-auto mt-2 w-full bg-[#E8EDE5] h-1 rounded-full overflow-hidden">
            <div
              className="bg-amber-500 h-full transition-all duration-250 ease-linear"
              style={{ width: `${cycleProgress}%` }}
            />
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* MAIN CONTENT CANVAS                                                  */}
      {/* ==================================================================== */}
      <main className="flex-1 max-w-[1920px] w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {viewMode === "PANELS" ? (
          /* ============================================================== */
          /* 3 SPLIT PANELS: LIVE ON STAGE | COMPLETED | UPCOMING QUEUE     */
          /* ============================================================== */
          <section aria-label="Live Festival Split Panels">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* ============================================================== */}
            {/* PANEL 1: 🔴 LIVE ON STAGE                                      */}
            {/* ============================================================== */}
            <div className="bg-white border-2 border-rose-200 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col min-h-[500px]">
              {/* Panel Header */}
              <div className="flex items-center justify-between pb-3.5 border-b border-rose-100 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-3.5 w-3.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-600"></span>
                  </span>
                  <div>
                    <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 flex items-center gap-2">
                      <span>LIVE ON STAGE</span>
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {livePages > 1 && (
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                      {(panelPage % livePages) + 1}/{livePages}
                    </span>
                  )}
                  <span className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">
                    {data.liveCompetitions.length} Live
                  </span>
                </div>
              </div>

              {/* Panel Content (Zero-Scroll Paginated Cards) */}
              {data.liveCompetitions.length === 0 ? (
                <div className="flex-1 min-h-[280px] rounded-2xl bg-rose-50/30 border border-dashed border-rose-200 flex flex-col items-center justify-center p-6 text-center text-slate-500">
                  <div className="h-12 w-12 rounded-2xl bg-white border border-rose-200 flex items-center justify-center text-rose-600 mb-3 shadow-xs">
                    <Hourglass className="h-6 w-6" />
                  </div>
                  <p className="font-extrabold text-slate-900 text-sm sm:text-base">
                    No competitions currently live on stage.
                  </p>
                  <p className="text-xs text-slate-600 max-w-xs mt-1.5 leading-relaxed">
                    Events started from the Stage Control desk will immediately appear here with real-time performance timers.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5 overflow-hidden">
                  {liveSlice.map((comp) => {
                    const currentSecs =
                      liveDurations[comp.schedule_id] ?? comp.net_active_seconds;
                    return (
                      <div
                        key={comp.schedule_id}
                        className={`rounded-2xl border-2 p-4 transition-all shadow-sm ${
                          comp.status === "PAUSED"
                            ? "bg-amber-50/60 border-amber-300"
                            : "bg-rose-50/20 border-rose-300 hover:border-rose-400"
                        }`}
                      >
                        {/* Venue & Metadata Badge */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-rose-100">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#426C5B] bg-[#E8F0EB] px-2.5 py-1 rounded-lg border border-[#C8DACF]">
                            <Building className="h-3.5 w-3.5 text-[#426C5B]" />
                            {comp.venue_name}
                          </span>
                          <LiveStatusBadge status={comp.status} />
                        </div>

                        {/* Competition Titles */}
                        <div className="pt-2.5 space-y-0.5">
                          <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                            <span className="text-[#426C5B] block">{comp.competition_name_telugu}</span>
                            <span className="text-slate-800 text-sm font-bold block">{comp.competition_name_english}</span>
                          </h3>
                        </div>

                        {/* Timings & Net Active Timer */}
                        <div className="mt-3 pt-3 border-t border-rose-100/70 flex items-center justify-between">
                          <div className="text-xs text-slate-600 space-y-0.5">
                            <div>
                              Started:{" "}
                              <strong className="text-slate-900 font-bold">
                                {comp.actual_start_at
                                  ? new Date(comp.actual_start_at).toLocaleTimeString("en-IN", {
                                      timeZone: "Asia/Kolkata",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                      hour12: true,
                                    })
                                  : comp.scheduled_start_time}
                              </strong>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Format: <strong>{comp.participation_format}</strong>
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                              {comp.status === "PAUSED" ? "Time (Paused)" : "Active Time"}
                            </div>
                            <div className="text-2xl font-black font-mono text-slate-900 tracking-tight">
                              {formatDuration(currentSecs)}
                            </div>
                            {comp.is_overrun && (
                              <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded uppercase tracking-wider inline-block">
                                Slot Overrun
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Pause reason box if paused */}
                        {comp.status === "PAUSED" && comp.pause_reason && (
                          <div className="mt-2.5 p-2 rounded-xl bg-amber-100/80 border border-amber-300 text-amber-900 text-xs flex items-start gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700 mt-0.5" />
                            <span>
                              <strong>Paused:</strong> {comp.pause_reason}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ============================================================== */}
            {/* PANEL 2: ✅ COMPLETED                                          */}
            {/* ============================================================== */}
            <div className="bg-white border-2 border-emerald-200 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col min-h-[500px]">
              {/* Panel Header */}
              <div className="flex items-center justify-between pb-3.5 border-b border-emerald-100 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="h-3.5 w-3.5 rounded-full bg-emerald-600 inline-flex items-center justify-center text-white text-[10px] font-black">
                    ✓
                  </span>
                  <div>
                    <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900">
                      COMPLETED
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {completedPages > 1 && (
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                      {(panelPage % completedPages) + 1}/{completedPages}
                    </span>
                  )}
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    {completedAll.length} Finished
                  </span>
                </div>
              </div>

              {/* Panel Content (Zero-Scroll Paginated Cards) */}
              {completedAll.length === 0 ? (
                <div className="flex-1 min-h-[280px] rounded-2xl bg-emerald-50/30 border border-dashed border-emerald-200 flex flex-col items-center justify-center p-6 text-center text-slate-500">
                  <div className="h-12 w-12 rounded-2xl bg-white border border-emerald-200 flex items-center justify-center text-emerald-600 mb-3 shadow-xs">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <p className="font-extrabold text-slate-900 text-sm sm:text-base">
                    No competitions completed yet today.
                  </p>
                  <p className="text-xs text-slate-600 max-w-xs mt-1.5 leading-relaxed">
                    As events finish and results are recorded by stage coordinators, completed sessions will display here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5 overflow-hidden">
                  {completedSlice.map((comp) => {
                    const isCancelled = comp.status === "CANCELLED";
                    return (
                      <div
                        key={comp.schedule_id}
                        className={`rounded-2xl border p-4 transition-all shadow-xs ${
                          isCancelled
                            ? "bg-slate-50 border-slate-300"
                            : "bg-emerald-50/30 border-emerald-200 hover:border-emerald-300"
                        }`}
                      >
                        {/* Venue & Status */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-100">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200">
                            <Building className="h-3 w-3 text-slate-500" />
                            {comp.venue_name}
                          </span>
                          <LiveStatusBadge status={comp.status} />
                        </div>

                        {/* Title */}
                        <div className="pt-2 space-y-0.5">
                          <h4 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                            <span className="text-[#426C5B] block">{comp.competition_name_telugu}</span>
                            <span className="text-slate-700 text-xs font-semibold block">{comp.competition_name_english}</span>
                          </h4>
                        </div>

                        {/* Timings */}
                        <div className="mt-2.5 pt-2 border-t border-emerald-100/60 flex items-center justify-between text-xs text-slate-600">
                          <span>
                            Slot: <strong className="text-slate-800">{comp.scheduled_start_time}</strong>
                          </span>
                          {comp.actual_completed_at && (
                            <span className="text-emerald-800 font-bold">
                              Completed:{" "}
                              {new Date(comp.actual_completed_at).toLocaleTimeString("en-IN", {
                                timeZone: "Asia/Kolkata",
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: true,
                              })}
                            </span>
                          )}
                        </div>

                        {/* Cancellation reason if cancelled */}
                        {isCancelled && comp.cancellation_reason && (
                          <div className="mt-2 p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                            <strong>Reason:</strong> {comp.cancellation_reason}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ============================================================== */}
            {/* PANEL 3: ⏳ UPCOMING QUEUE                                     */}
            {/* ============================================================== */}
            <div className="bg-white border-2 border-blue-200 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col min-h-[500px]">
              {/* Panel Header */}
              <div className="flex items-center justify-between pb-3.5 border-b border-blue-100 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="h-3.5 w-3.5 rounded-full bg-blue-600 inline-flex items-center justify-center text-white text-[10px]">
                    <Clock className="h-2.5 w-2.5" />
                  </span>
                  <div>
                    <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900">
                      UPCOMING QUEUE
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {upcomingPages > 1 && (
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                      {(panelPage % upcomingPages) + 1}/{upcomingPages}
                    </span>
                  )}
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                    {data.upcomingCompetitions.length} Scheduled
                  </span>
                </div>
              </div>

              {/* Panel Content (Zero-Scroll Paginated Cards) */}
              {data.upcomingCompetitions.length === 0 ? (
                <div className="flex-1 min-h-[280px] rounded-2xl bg-blue-50/30 border border-dashed border-blue-200 flex flex-col items-center justify-center p-6 text-center text-slate-500">
                  <div className="h-12 w-12 rounded-2xl bg-white border border-blue-200 flex items-center justify-center text-blue-600 mb-3 shadow-xs">
                    <Calendar className="h-6 w-6" />
                  </div>
                  <p className="font-extrabold text-slate-900 text-sm sm:text-base">
                    No upcoming competitions scheduled for today.
                  </p>
                  <p className="text-xs text-slate-600 max-w-xs mt-1.5 leading-relaxed">
                    All scheduled sessions for Day {selectedDay} are either currently on stage or have concluded.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 overflow-hidden">
                  {upcomingSlice.map((up) => {
                    const isClosingSoon =
                      up.registration_status === "CLOSING_SOON" ||
                      up.registration_status === "FIVE_MINUTES_LEFT";
                    const isClosed = up.registration_status === "CLOSED";

                    return (
                      <div
                        key={up.schedule_id}
                        className="rounded-2xl border border-slate-200 bg-[#FAFBF9] p-3.5 hover:bg-white hover:border-blue-300 transition-all shadow-2xs"
                      >
                        {/* Top: Venue & Scheduled Time */}
                        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#426C5B] bg-[#E8F0EB] px-2 py-0.5 rounded-lg border border-[#C8DACF]">
                            <Building className="h-3 w-3 text-[#426C5B]" />
                            {up.venue_name}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-black text-blue-900 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-lg">
                            <Clock className="h-3 w-3 text-blue-700" />
                            {up.scheduled_start_time}
                          </span>
                        </div>

                        {/* Title */}
                        <div className="pt-2">
                          <h4 className="text-sm font-bold text-slate-900 truncate">
                            <span className="text-[#426C5B]">{up.competition_name_telugu}</span>
                            <span className="text-slate-400 font-normal mx-1">·</span>
                            <span>{up.competition_name_english}</span>
                          </h4>
                        </div>

                        {/* Bottom: Execution Status & Registration Cutoff Alert */}
                        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <LiveStatusBadge status={up.status} />

                          <div>
                            {isClosingSoon ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full animate-pulse">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-600 animate-ping" />
                                Reg: Closing Soon
                              </span>
                            ) : isClosed ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-700 bg-slate-200 px-2 py-0.5 rounded-full">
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
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
        ) : (
        /* ================================================================== */
        /* VIEW 2: FULL COMPETITION SCHEDULE (WITH AUTO-ROTATION)             */
        /* ================================================================== */
        <section aria-labelledby="section-c-heading" className="bg-white border-2 border-[#DFE5DC] rounded-3xl p-5 sm:p-7 shadow-sm">
          {/* Header & Rotation Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#EDF0EB] gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-[#426C5B]" />
                <h2
                  id="section-c-heading"
                  className="text-base sm:text-xl font-black tracking-tight text-[#29332F] flex flex-wrap items-center gap-2"
                >
                  <span>FULL COMPETITION SCHEDULE · DAY {selectedDay}</span>
                  <span className="text-xs font-bold text-[#426C5B] bg-[#E8F0EB] px-2.5 py-0.5 rounded-full border border-[#C8DACF]">
                    {data.eventInfo.currentDate}
                  </span>
                </h2>
              </div>
              <p className="text-xs text-[#77817B] mt-0.5">
                Complete chronological timetable for Day {selectedDay} ({filteredSchedule.length} total sessions). Automatically rotates every {rotationSeconds}s.
              </p>
            </div>

            {/* Quick Day Switcher & Pagination Controls */}
            <div className="flex flex-wrap items-center gap-3 self-end md:self-auto">
              {/* In-view Day Switcher */}
              <div className="inline-flex rounded-xl p-1 bg-[#F4F6F2] border border-[#DFE5DC]">
                {([1, 2, 3] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleSelectDay(d)}
                    className={`px-3 py-1 rounded-lg text-xs font-black transition-all ${
                      selectedDay === d
                        ? "bg-[#426C5B] text-white shadow-xs"
                        : "text-[#526058] hover:bg-white hover:text-slate-900"
                    }`}
                  >
                    Day {d}
                  </button>
                ))}
              </div>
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
            <div>
              {/* Mobile / Small Screen Card Grid (Zero Horizontal Scroll) */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {paginatedSchedule.map((entry) => {
                  const isLive = entry.execution_status === "LIVE";
                  const isPaused = entry.execution_status === "PAUSED";
                  return (
                    <div
                      key={entry.schedule_id}
                      className={`rounded-2xl border p-3.5 space-y-2 ${
                        isLive
                          ? "bg-rose-50/30 border-rose-200"
                          : isPaused
                          ? "bg-amber-50/30 border-amber-200"
                          : "bg-[#FAFBF9] border-[#E6EAE5]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-xs text-[#29332F]">
                          {entry.scheduled_start_time} - {entry.scheduled_end_time}
                        </span>
                        <LiveStatusBadge status={entry.execution_status} />
                      </div>
                      <div className="font-bold text-sm text-[#29332F] leading-snug">
                        <span className="text-[#426C5B] block">{entry.competition_name_telugu}</span>
                        <span>{entry.competition_name_english}</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70 text-xs">
                        <span className="font-semibold text-slate-700">
                          {entry.venue_name} · {entry.category}
                        </span>
                        <span className="text-[11px] font-bold text-[#2A5243]">
                          {entry.registration_status === "OPEN"
                            ? "Reg Open"
                            : entry.registration_status === "CLOSING_SOON" ||
                              entry.registration_status === "FIVE_MINUTES_LEFT"
                            ? "Closing Soon"
                            : "Reg Closed"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop / LED TV Fixed Table (Zero Horizontal & Zero Vertical Scroll) */}
              <div className="hidden md:block w-full">
                <table className="w-full table-fixed text-left text-xs lg:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6EAE5] text-[#526058] font-bold text-xs uppercase tracking-wider bg-[#F9FAF8]">
                      <th className="py-3 px-3 w-[17%] rounded-l-xl">Time Slot</th>
                      <th className="py-3 px-3 w-[34%]">Competition</th>
                      <th className="py-3 px-3 w-[19%]">Venue &amp; Category</th>
                      <th className="py-3 px-3 w-[14%]">Registration</th>
                      <th className="py-3 px-3 w-[16%] text-right rounded-r-xl">Status</th>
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
                          <td className="py-3 px-3 font-mono font-bold text-[#29332F] text-xs break-words">
                            {entry.scheduled_start_time} - {entry.scheduled_end_time}
                          </td>

                          <td className="py-3 px-3 break-words">
                            <div className="font-bold text-[#29332F] text-sm leading-snug">
                              <span className="text-[#426C5B]">{entry.competition_name_telugu}</span>
                              <span className="text-gray-400 font-normal mx-1">·</span>
                              <span>{entry.competition_name_english}</span>
                            </div>
                            <div className="text-[11px] text-[#77817B] mt-0.5">
                              {entry.schedule_code} · {entry.participation_format}
                            </div>
                          </td>

                          <td className="py-3 px-3 text-xs break-words">
                            <div className="font-bold text-[#29332F]">{entry.venue_name}</div>
                            <div className="text-[#526058]">{entry.category}</div>
                          </td>

                          <td className="py-3 px-3">
                            {entry.registration_status === "OPEN" ? (
                              <span className="text-[11px] font-bold text-[#2A5243] bg-[#E8F0EB] px-2.5 py-0.5 rounded-full border border-[#C2D8CB] inline-block">
                                Open
                              </span>
                            ) : entry.registration_status === "CLOSING_SOON" ||
                              entry.registration_status === "FIVE_MINUTES_LEFT" ? (
                              <span className="text-[11px] font-extrabold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300 animate-pulse inline-block">
                                Closing Soon
                              </span>
                            ) : (
                              <span className="text-[11px] font-bold text-gray-600 bg-gray-100 px-2.5 py-0.5 rounded-full inline-block">
                                Closed
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-3 text-right">
                            <LiveStatusBadge status={entry.execution_status} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
        )}
        {/* ================================================================== */}
        {/* SECTION D: STAGE WAYFINDING GUIDE (WHERE TO GO FROM MAIN GATE)     */}
        {/* ================================================================== */}
        {data.venueStatuses && data.venueStatuses.length > 0 && (
          <section className="rounded-2xl border border-[#D7E2D5] bg-white px-5 py-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[#1F6A4A]" />
                <h2 className="text-xs font-black uppercase tracking-wider text-[#14201A]">
                  Festival Venue Locations Guide — Across All 4 Venues
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-[#426C5B]">
                Scan Gate QR (<code className="font-mono">/m</code>) for interactive map on phone
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {data.venueStatuses.map((v) => {
                const dir =
                  data.settings?.venue_directions?.[v.venue_id] ||
                  "Follow Trust Direction Boards from Main Courtyard.";
                return (
                  <div
                    key={v.venue_id}
                    className="rounded-xl border border-[#E5EBE2] bg-[#FAFBF9] p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#14201A]">
                        <MapPin className="h-3.5 w-3.5 text-[#1F6A4A]" />
                        {v.venue_name}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          v.status === "LIVE"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {v.status === "LIVE" ? "LIVE" : v.venue_code}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#526058] leading-snug">{dir}</p>
                  </div>
                );
              })}
            </div>
          </section>
        )}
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
