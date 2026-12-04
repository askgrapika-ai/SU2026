"use client";

import React, { useState, useTransition, useMemo } from "react";
import Link from "next/link";
import {
  Radio,
  Tv,
  Play,
  Pause,
  CheckCircle2,
  Clock,
  Megaphone,
  Sliders,
  Plus,
  Trash2,
  ExternalLink,
  Smartphone,
  MapPin,
  Search,
  Power,
  RefreshCw,
  AlertTriangle,
  Eye,
  EyeOff,
} from "lucide-react";
import { SessionExecution } from "@/types/live";
import { DisplaySettings, LiveAnnouncement, AnnouncementPriority } from "@/types/display";
import {
  startCompetitionAction,
  pauseCompetitionAction,
  resumeCompetitionAction,
  completeCompetitionAction,
  rescheduleCompetitionAction,
} from "@/lib/live/actions";
import {
  updateDisplaySettingsAction,
  createAnnouncementAction,
  updateAnnouncementAction,
  deleteAnnouncementAction,
} from "@/lib/display/actions";
import { LiveStatusBadge } from "./live-status-badge";

interface MobileLedRemoteProps {
  initialSettings: DisplaySettings;
  initialAnnouncements: LiveAnnouncement[];
  initialSessions: SessionExecution[];
}

function addMinutesToTime(timeStr: string, minutesToAdd: number): string {
  const parts = (timeStr || "09:00").split(":");
  const h = parseInt(parts[0] || "9", 10);
  const m = parseInt(parts[1] || "0", 10);
  const total = Math.min(23 * 60 + 55, Math.max(0, h * 60 + m + minutesToAdd));
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, "0")}:${String(nm).padStart(2, "0")}`;
}

export function MobileLedRemote({
  initialSettings,
  initialAnnouncements,
  initialSessions,
}: MobileLedRemoteProps) {
  const [settings, setSettings] = useState<DisplaySettings>(initialSettings);
  const [announcements, setAnnouncements] = useState<LiveAnnouncement[]>(initialAnnouncements);
  const [sessions, setSessions] = useState<SessionExecution[]>(initialSessions);

  const [activeTab, setActiveTab] = useState<"STAGES" | "ALERTS" | "SCREEN">("STAGES");
  const [dayFilter, setDayFilter] = useState<"ALL" | 1 | 2 | 3>(
    initialSettings.active_event_day || 1
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const [toastMsg, setToastMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Pause modal state for quick mobile pause reason
  const [pauseTarget, setPauseTarget] = useState<SessionExecution | null>(null);
  const [pauseReason, setPauseReason] = useState("Short Break / Judge Review");

  // New announcement state
  const [alertTitle, setAlertTitle] = useState("");
  const [alertMessage, setAlertMessage] = useState("");
  const [alertPriority, setAlertPriority] = useState<AnnouncementPriority>("URGENT");

  // Maintenance message state
  const [maintenanceText, setMaintenanceText] = useState(
    initialSettings.maintenance_message ||
      "The live display is temporarily paused for stage updates. Competitions continue as scheduled."
  );

  const notify = (type: "success" | "error", text: string) => {
    setToastMsg({ type, text });
    setTimeout(() => setToastMsg(null), 3500);
  };

  // =========================================================================
  // LED MASTER & LAYOUT HANDLERS
  // =========================================================================
  const handleUpdateSettings = (updates: Partial<DisplaySettings>, successText?: string) => {
    startTransition(async () => {
      const res = await updateDisplaySettingsAction(updates);
      if (res.success && res.settings) {
        setSettings(res.settings);
        notify("success", successText || "LED Board updated live!");
      } else {
        notify("error", res.message || "Failed to update LED board.");
      }
    });
  };

  // =========================================================================
  // STAGE CONTROL HANDLERS
  // =========================================================================
  const handleStartStage = (s: SessionExecution) => {
    startTransition(async () => {
      const res = await startCompetitionAction(s.schedule_id);
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((item) => (item.schedule_id === res.session!.schedule_id ? res.session! : item))
        );
        notify("success", `${s.competition_name_english} is now LIVE on LED!`);
      } else {
        notify("error", res.message);
      }
    });
  };

  const handleResumeStage = (s: SessionExecution) => {
    startTransition(async () => {
      const res = await resumeCompetitionAction(s.schedule_id);
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((item) => (item.schedule_id === res.session!.schedule_id ? res.session! : item))
        );
        notify("success", `${s.competition_name_english} resumed LIVE.`);
      } else {
        notify("error", res.message);
      }
    });
  };

  const handleCompleteStage = (s: SessionExecution) => {
    startTransition(async () => {
      const res = await completeCompetitionAction(s.schedule_id);
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((item) => (item.schedule_id === res.session!.schedule_id ? res.session! : item))
        );
        notify("success", `${s.competition_name_english} marked Completed.`);
      } else {
        notify("error", res.message);
      }
    });
  };

  const handleConfirmPause = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pauseTarget) return;
    startTransition(async () => {
      const res = await pauseCompetitionAction(pauseTarget.schedule_id, pauseReason);
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((item) => (item.schedule_id === res.session!.schedule_id ? res.session! : item))
        );
        setPauseTarget(null);
        notify("success", `${pauseTarget.competition_name_english} paused on LED.`);
      } else {
        notify("error", res.message);
      }
    });
  };

  const handleQuickDelay = (s: SessionExecution, mins: number) => {
    startTransition(async () => {
      const nextStart = addMinutesToTime(s.scheduled_start_time, mins);
      const nextEnd = addMinutesToTime(s.scheduled_end_time, mins);
      const res = await rescheduleCompetitionAction({
        schedule_id: s.schedule_id,
        event_day: s.event_day,
        event_date: s.event_date,
        start_time: nextStart,
        end_time: nextEnd,
        venue_id: s.venue_id,
        reason: `Delayed by +${mins} mins via Mobile LED Remote`,
        user_name: "Mobile Stage Remote",
      });
      if (res.success && res.session) {
        setSessions((prev) =>
          prev.map((item) => (item.schedule_id === res.session!.schedule_id ? res.session! : item))
        );
        notify("success", `Shifted ${s.competition_name_english} to ${nextStart} on LED.`);
      } else {
        notify("error", res.message);
      }
    });
  };

  // =========================================================================
  // ANNOUNCEMENTS HANDLERS
  // =========================================================================
  const handleBroadcastAlert = (
    title: string,
    message: string,
    priority: AnnouncementPriority
  ) => {
    if (!title.trim() || !message.trim()) {
      notify("error", "Enter both title and alert message.");
      return;
    }
    startTransition(async () => {
      const res = await createAnnouncementAction({
        title: title.trim(),
        message: message.trim(),
        priority,
        display_start: new Date().toISOString(),
        display_end: new Date(Date.now() + 3 * 86400 * 1000).toISOString(),
        status: "PUBLISHED",
      });
      if (res.success && res.announcement) {
        setAnnouncements((prev) => [res.announcement!, ...prev]);
        setAlertTitle("");
        setAlertMessage("");
        notify("success", "Alert broadcasted to LED ticker!");
      } else {
        notify("error", res.message || "Failed to send alert.");
      }
    });
  };

  const handleToggleAnnouncement = (ann: LiveAnnouncement) => {
    const nextStatus = ann.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    startTransition(async () => {
      const res = await updateAnnouncementAction(ann.id, { status: nextStatus });
      if (res.success && res.announcement) {
        setAnnouncements((prev) =>
          prev.map((a) => (a.id === ann.id ? res.announcement! : a))
        );
        notify("success", nextStatus === "PUBLISHED" ? "Shown on LED." : "Hidden from LED.");
      }
    });
  };

  const handleDeleteAnnouncement = (id: string) => {
    startTransition(async () => {
      const res = await deleteAnnouncementAction(id);
      if (res.success) {
        setAnnouncements((prev) => prev.filter((a) => a.id !== id));
        notify("success", "Announcement removed.");
      }
    });
  };

  // Sort stages so LIVE / PAUSED / STARTING_SOON appear first
  const filteredSessions = useMemo(() => {
    const rank: Record<string, number> = {
      LIVE: 1,
      PAUSED: 2,
      STARTING_SOON: 3,
      CLOSING_SOON: 4,
      REGISTRATION_OPEN: 5,
      SCHEDULED: 6,
      REGISTRATION_CLOSED: 7,
      COMPLETED: 8,
      CANCELLED: 9,
    };

    return sessions
      .filter((s) => {
        if (dayFilter !== "ALL" && s.event_day !== dayFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            s.competition_name_english.toLowerCase().includes(q) ||
            s.venue_name.toLowerCase().includes(q) ||
            s.competition_code.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => (rank[a.status] || 50) - (rank[b.status] || 50));
  }, [sessions, dayFilter, searchQuery]);

  const liveCount = sessions.filter((s) => s.status === "LIVE").length;
  const publishedAlertsCount = announcements.filter((a) => a.status === "PUBLISHED").length;

  return (
    <div className="max-w-2xl mx-auto pb-16 space-y-4">
      {/* 1. STICKY MOBILE REMOTE HEADER */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight">Mobile LED Remote</h1>
              <p className="text-[11px] text-slate-300">
                Changes reflect on LED Screen &amp; /m within 4s
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              handleUpdateSettings(
                { is_enabled: !settings.is_enabled },
                settings.is_enabled ? "LED Board switched to Pause Screen" : "LED Board is now LIVE!"
              )
            }
            className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all active:scale-95 ${
              settings.is_enabled
                ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                : "bg-amber-400 text-slate-950 hover:bg-amber-300"
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            {settings.is_enabled ? "LED LIVE" : "LED PAUSED"}
          </button>
        </div>

        {/* Active Day Remote Switcher & Quick Preview Links */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mr-1">
              LED Day:
            </span>
            {([1, 2, 3] as const).map((d) => (
              <button
                key={d}
                type="button"
                disabled={isPending}
                onClick={() => {
                  setDayFilter(d);
                  handleUpdateSettings(
                    { active_event_day: d },
                    `LED & Mobile Feed switched to Day ${d}`
                  );
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  settings.active_event_day === d
                    ? "bg-white text-slate-900 shadow-xs"
                    : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
              >
                Day {d}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              href="/display/main"
              target="_blank"
              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold flex items-center gap-1"
            >
              <Tv className="h-3.5 w-3.5" />
              LED View
              <ExternalLink className="h-2.5 w-2.5" />
            </Link>
            <Link
              href="/m"
              target="_blank"
              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold flex items-center gap-1"
            >
              /m Feed
              <ExternalLink className="h-2.5 w-2.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* LIVE FEEDBACK TOAST */}
      {toastMsg && (
        <div
          className={`p-3 rounded-xl text-xs font-bold flex items-center justify-between shadow-sm ${
            toastMsg.type === "success"
              ? "bg-emerald-600 text-white"
              : "bg-rose-600 text-white"
          }`}
        >
          <span>{toastMsg.text}</span>
          {isPending && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
        </div>
      )}

      {/* 2. LARGE MOBILE TAB BAR */}
      <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab("STAGES")}
          className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === "STAGES"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Radio className="h-4 w-4 text-rose-600" />
          <span>Stages ({liveCount} Live)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("ALERTS")}
          className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === "ALERTS"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Megaphone className="h-4 w-4 text-amber-600" />
          <span>Ticker ({publishedAlertsCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("SCREEN")}
          className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeTab === "SCREEN"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Sliders className="h-4 w-4 text-[#426C5B]" />
          <span>Screen</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: STAGES (START / PAUSE / RESUME / COMPLETE / +15M DELAY) */}
      {/* ===================================================================== */}
      {activeTab === "STAGES" && (
        <div className="space-y-3">
          {/* Search + Day Pill Filters */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 space-y-2.5">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search competition or venue..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#426C5B]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(["ALL", 1, 2, 3] as const).map((d) => (
                <button
                  key={String(d)}
                  type="button"
                  onClick={() => setDayFilter(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                    dayFilter === d
                      ? "bg-[#426C5B] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {d === "ALL" ? "All Days" : `Day ${d}`}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Stage Cards */}
          <div className="space-y-2.5">
            {filteredSessions.map((s) => (
              <div
                key={s.schedule_id}
                className={`bg-white rounded-2xl border p-4 shadow-2xs space-y-3 ${
                  s.status === "LIVE"
                    ? "border-emerald-400 ring-2 ring-emerald-100"
                    : s.status === "PAUSED"
                    ? "border-amber-300"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                      <span>Day {s.event_day}</span>
                      <span>•</span>
                      <span className="flex items-center gap-0.5 text-slate-700">
                        <MapPin className="h-3 w-3" />
                        {s.venue_name}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-0.5">
                        <Clock className="h-3 w-3" />
                        {s.scheduled_start_time}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                      {s.competition_name_english}
                    </h3>
                    <p className="text-xs font-telugu text-slate-500">{s.competition_name_telugu}</p>
                  </div>

                  <LiveStatusBadge status={s.status} />
                </div>

                {/* Big Thumb Action Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {(s.status === "SCHEDULED" ||
                    s.status === "STARTING_SOON" ||
                    s.status === "REGISTRATION_OPEN" ||
                    s.status === "CLOSING_SOON" ||
                    s.status === "REGISTRATION_CLOSED") && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleStartStage(s)}
                      className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Start Live
                    </button>
                  )}

                  {s.status === "LIVE" && (
                    <>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          setPauseTarget(s);
                          setPauseReason("Short Break / Judge Review");
                        }}
                        className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
                      >
                        <Pause className="h-3.5 w-3.5" />
                        Pause Stage
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleCompleteStage(s)}
                        className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Complete
                      </button>
                    </>
                  )}

                  {s.status === "PAUSED" && (
                    <>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleResumeStage(s)}
                        className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Resume Live
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleCompleteStage(s)}
                        className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Complete
                      </button>
                    </>
                  )}

                  {s.status !== "COMPLETED" && s.status !== "CANCELLED" && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleQuickDelay(s, 15)}
                      className="py-2.5 px-3 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-center gap-1 active:scale-95"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      +15m Delay
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: TICKER & FLASH ALERTS */}
      {/* ===================================================================== */}
      {activeTab === "ALERTS" && (
        <div className="space-y-4">
          {/* 1-Tap Preset Alerts */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              1-Tap Quick Festival Alerts
            </h3>
            <div className="grid grid-cols-1 gap-2">
              {[
                {
                  title: "Stage Reporting Call",
                  msg: "Participants for the next competition: Please report to the stage check-in desk 15 minutes early.",
                  priority: "IMPORTANT" as AnnouncementPriority,
                },
                {
                  title: "Lunch Intermission Notice",
                  msg: "Lunch break is now in progress. Afternoon competitions will resume promptly at 02:00 PM.",
                  priority: "URGENT" as AnnouncementPriority,
                },
                {
                  title: "Prize Distribution Ceremony",
                  msg: "All competition winners and parents: Please assemble at Open Dias for the Prize Distribution Ceremony.",
                  priority: "URGENT" as AnnouncementPriority,
                },
              ].map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  disabled={isPending}
                  onClick={() =>
                    handleBroadcastAlert(preset.title, preset.msg, preset.priority)
                  }
                  className="text-left p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{preset.title}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      Tap to Send
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">{preset.msg}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Ticker Broadcast Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleBroadcastAlert(alertTitle, alertMessage, alertPriority);
            }}
            className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-[#426C5B]" />
              Send Custom Alert to LED Ticker
            </h3>

            <input
              type="text"
              value={alertTitle}
              onChange={(e) => setAlertTitle(e.target.value)}
              placeholder="Alert Title (e.g. Bhagavad Gita Results Ready)"
              className="w-full px-3 py-2 text-sm border rounded-xl bg-slate-50 focus:outline-hidden focus:ring-2 focus:ring-[#426C5B]"
              required
            />

            <textarea
              rows={2}
              value={alertMessage}
              onChange={(e) => setAlertMessage(e.target.value)}
              placeholder="Scrolling message to show on the big LED screen..."
              className="w-full px-3 py-2 text-sm border rounded-xl bg-slate-50 focus:outline-hidden focus:ring-2 focus:ring-[#426C5B]"
              required
            />

            <div className="flex items-center gap-2">
              {(["URGENT", "IMPORTANT", "NORMAL"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAlertPriority(p)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                    alertPriority === p
                      ? p === "URGENT"
                        ? "bg-rose-600 text-white border-rose-600"
                        : p === "IMPORTANT"
                        ? "bg-amber-500 text-white border-amber-500"
                        : "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full py-3 rounded-xl bg-[#426C5B] hover:bg-[#315B49] text-white text-xs font-extrabold shadow-xs"
            >
              Broadcast to LED Board Now
            </button>
          </form>

          {/* Active Announcements */}
          <div className="space-y-2">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        ann.status === "PUBLISHED"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {ann.status === "PUBLISHED" ? "ON LED" : "HIDDEN"}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">{ann.priority}</span>
                  </div>
                  <div className="text-xs font-bold text-slate-900">{ann.title}</div>
                  <div className="text-[11px] text-slate-600">{ann.message}</div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleAnnouncement(ann)}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
                    title={ann.status === "PUBLISHED" ? "Hide from LED" : "Show on LED"}
                  >
                    {ann.status === "PUBLISHED" ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAnnouncement(ann.id)}
                    className="p-2 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: SCREEN SECTIONS & SPEED */}
      {/* ===================================================================== */}
      {activeTab === "SCREEN" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Visible LED Board Panels</h3>
            {[
              {
                key: "show_live" as const,
                label: "Currently Live Stages",
                desc: "Show active stages with live running timers",
              },
              {
                key: "show_upcoming" as const,
                label: "Up Next Queue",
                desc: "Show upcoming competitions & starting times",
              },
              {
                key: "show_completed" as const,
                label: "Completed Competitions",
                desc: "Show recently finished stages on screen",
              },
              {
                key: "show_announcements" as const,
                label: "Bottom Scrolling Ticker",
                desc: "Show urgent call-outs & schedule alerts bar",
              },
            ].map((item) => {
              const enabled = settings[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={isPending}
                  onClick={() => handleUpdateSettings({ [item.key]: !enabled })}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 text-left"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">{item.label}</div>
                    <div className="text-[11px] text-slate-500">{item.desc}</div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                      enabled ? "bg-emerald-600 text-white" : "bg-slate-300 text-slate-700"
                    }`}
                  >
                    {enabled ? "ON" : "OFF"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Page Rotation Timer</h3>
            <div className="grid grid-cols-5 gap-2">
              {[10, 15, 20, 30, 45].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  disabled={isPending}
                  onClick={() =>
                    handleUpdateSettings(
                      { schedule_rotation_seconds: sec },
                      `Rotation interval set to ${sec}s`
                    )
                  }
                  className={`py-2 rounded-xl text-xs font-bold border ${
                    settings.schedule_rotation_seconds === sec
                      ? "bg-[#426C5B] text-white border-[#426C5B]"
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>

            <h3 className="text-sm font-bold text-slate-900 pt-2">Ticker Speed</h3>
            <div className="grid grid-cols-3 gap-2">
              {(["slow", "normal", "fast"] as const).map((speed) => (
                <button
                  key={speed}
                  type="button"
                  disabled={isPending}
                  onClick={() =>
                    handleUpdateSettings(
                      { announcement_speed: speed },
                      `Ticker speed set to ${speed}`
                    )
                  }
                  className={`py-2 rounded-xl text-xs font-bold border capitalize ${
                    settings.announcement_speed === speed
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  {speed}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Pause / Maintenance Screen Message
            </h3>
            <textarea
              rows={2}
              value={maintenanceText}
              onChange={(e) => setMaintenanceText(e.target.value)}
              className="w-full px-3 py-2 text-xs border rounded-xl bg-slate-50"
            />
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                handleUpdateSettings(
                  { maintenance_message: maintenanceText },
                  "Pause screen message saved"
                )
              }
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              Save Pause Message
            </button>
          </div>
        </div>
      )}

      {/* PAUSE REASON MODAL */}
      {pauseTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleConfirmPause}
            className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-bold text-slate-900">
              Pause {pauseTarget.competition_name_english}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {[
                "Short Break / Judge Review",
                "Lunch Intermission",
                "Audio / Stage Setup",
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPauseReason(preset)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                    pauseReason === preset
                      ? "bg-amber-100 border-amber-400 text-amber-900"
                      : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={pauseReason}
              onChange={(e) => setPauseReason(e.target.value)}
              className="w-full px-3 py-2 text-sm border rounded-xl"
              required
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPauseTarget(null)}
                className="flex-1 py-2.5 rounded-xl border text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold"
              >
                Pause on LED
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
