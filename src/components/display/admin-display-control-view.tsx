"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  DisplaySettings,
  LiveAnnouncement,
  AnnouncementPriority,
  AnnouncementStatus,
  CreateAnnouncementInput,
} from "@/types/display";
import {
  updateDisplaySettingsAction,
  createAnnouncementAction,
  updateAnnouncementAction,
  deleteAnnouncementAction,
} from "@/lib/display/actions";
import {
  Radio,
  Tv,
  Calendar,
  Clock,
  Sparkles,
  Sliders,
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  Eye,
  Maximize2,
  Bell,
  Layers,
  Save,
  Check,
  MapPin,
  Navigation,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface AdminDisplayControlViewProps {
  initialSettings: DisplaySettings;
  initialAnnouncements: LiveAnnouncement[];
  venues?: Array<{ id: string; venue_name: string; venue_type?: string }>;
}

const FALLBACK_VENUES = [
  { id: "ven-agk", venue_name: "AGK Premises", venue_type: "Premises / Auditorium" },
  { id: "ven-sa", venue_name: "Sponsored Area", venue_type: "Covered Pavilion" },
  { id: "ven-od", venue_name: "Open Dias", venue_type: "Open Stage" },
  { id: "ven-all", venue_name: "All Areas", venue_type: "Across Venues" },
];

export function AdminDisplayControlView({
  initialSettings,
  initialAnnouncements,
  venues,
}: AdminDisplayControlViewProps) {
  const [settings, setSettings] = useState<DisplaySettings>(initialSettings);
  const [announcements, setAnnouncements] = useState<LiveAnnouncement[]>(initialAnnouncements);
  const [isPending, startTransition] = useTransition();
  const [savedSuccess, setSavedSuccess] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New Announcement Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [newPriority, setNewPriority] = useState<AnnouncementPriority>("NORMAL");
  const [newEndDays, setNewEndDays] = useState(3);

  // Edit Announcement Modal state
  const [editingAnn, setEditingAnn] = useState<LiveAnnouncement | null>(null);

  // Quick Notification Helper
  const showSuccess = (msg: string) => {
    setSavedSuccess(msg);
    setErrorMsg(null);
    setTimeout(() => setSavedSuccess(null), 4000);
  };

  const showError = (msg: string) => {
    setErrorMsg(msg);
    setSavedSuccess(null);
    setTimeout(() => setErrorMsg(null), 5000);
  };

  // 1. Save Settings Handler
  const handleUpdateSettings = (updates: Partial<DisplaySettings>) => {
    startTransition(async () => {
      const res = await updateDisplaySettingsAction(updates);
      if (res.success && res.settings) {
        setSettings(res.settings);
        showSuccess("Public display configuration saved successfully.");
      } else {
        showError(res.message || "Failed to update display settings.");
      }
    });
  };

  // 2. Add Announcement Handler
  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newMessage.trim()) {
      showError("Please enter both an announcement title and message content.");
      return;
    }

    const startIso = new Date().toISOString();
    const endIso = new Date(Date.now() + newEndDays * 86400 * 1000).toISOString();

    startTransition(async () => {
      const res = await createAnnouncementAction({
        title: newTitle,
        message: newMessage,
        priority: newPriority,
        display_start: startIso,
        display_end: endIso,
        status: "PUBLISHED",
      });

      if (res.success && res.announcement) {
        setAnnouncements([res.announcement, ...announcements]);
        setIsAddModalOpen(false);
        setNewTitle("");
        setNewMessage("");
        setNewPriority("NORMAL");
        showSuccess("Announcement published to public live display.");
      } else {
        showError(res.message || "Failed to publish announcement.");
      }
    });
  };

  // 3. Delete Announcement Handler
  const handleDeleteAnnouncement = (id: string) => {
    if (!confirm("Are you sure you want to remove this announcement from the public display?")) {
      return;
    }

    startTransition(async () => {
      const res = await deleteAnnouncementAction(id);
      if (res.success) {
        setAnnouncements(announcements.filter((a) => a.id !== id));
        showSuccess("Announcement removed from display.");
      } else {
        showError(res.message || "Failed to delete announcement.");
      }
    });
  };

  // 4. Toggle Announcement Status
  const handleToggleAnnStatus = (ann: LiveAnnouncement) => {
    const nextStatus: AnnouncementStatus =
      ann.status === "PUBLISHED" ? "ARCHIVED" : "PUBLISHED";

    startTransition(async () => {
      const res = await updateAnnouncementAction(ann.id, { status: nextStatus });
      if (res.success && res.announcement) {
        setAnnouncements(
          announcements.map((a) => (a.id === ann.id ? res.announcement! : a))
        );
        showSuccess(`Announcement status set to ${nextStatus}.`);
      } else {
        showError(res.message || "Failed to update status.");
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* ==================================================================== */}
      {/* PAGE HEADER                                                          */}
      {/* ==================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EDF0EB]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold text-[#426C5B] bg-[#E8F0EB] px-2 py-0.5 rounded-full uppercase tracking-wider">
              Phase 13 · Screen Broadcasting
            </span>
            <span className="text-gray-300">·</span>
            <span className="text-xs text-gray-500">Public Live Display Control Desk</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#29332F] tracking-tight">
            Live Display Control Center
          </h1>
          <p className="text-xs sm:text-sm text-[#77817B] mt-0.5">
            Configure screen rotation, active event day, live sections, and instant broadcast announcements.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/display/main"
            target="_blank"
            className="inline-flex items-center gap-2 bg-[#426C5B] text-white hover:bg-[#345749] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition-all"
          >
            <Tv className="h-4 w-4" />
            <span>Launch Public Display</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-80" />
          </Link>
        </div>
      </div>

      {/* Notifications */}
      {savedSuccess && (
        <div className="p-3.5 rounded-2xl bg-[#E8F0EB] border border-[#C2D8CB] text-[#2A5243] text-xs sm:text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2A5243]" />
          <span>{savedSuccess}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs sm:text-sm font-semibold flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ==================================================================== */}
      {/* QUICK STATUS & LAUNCH CARD                                           */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Master Display Power Toggle */}
        <div className="p-5 rounded-3xl bg-white border border-[#DFE5DC] shadow-sm flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
              Display Broadcast Status
            </span>
            <div className="flex items-center gap-2 pt-1">
              <span
                className={`h-3 w-3 rounded-full ${
                  settings.is_enabled ? "bg-emerald-500 animate-pulse" : "bg-gray-400"
                }`}
              />
              <span className="text-lg font-black text-[#29332F]">
                {settings.is_enabled ? "BROADCASTING LIVE" : "STANDBY (MAINTENANCE)"}
              </span>
            </div>
            <p className="text-xs text-[#77817B]">
              {settings.is_enabled
                ? "Public LED screens, televisions, and projectors are receiving real-time updates."
                : "Public screens show a friendly maintenance/standby notice."}
            </p>
          </div>

          <div className="pt-4">
            <Button
              variant={settings.is_enabled ? "outline" : "default"}
              size="sm"
              disabled={isPending}
              onClick={() => handleUpdateSettings({ is_enabled: !settings.is_enabled })}
              className={`w-full rounded-xl text-xs font-bold ${
                settings.is_enabled
                  ? "border-amber-300 text-amber-900 hover:bg-amber-50"
                  : "bg-[#426C5B] text-white hover:bg-[#345749]"
              }`}
            >
              {settings.is_enabled ? "Switch to Standby Mode" : "Enable Public Broadcast"}
            </Button>
          </div>
        </div>

        {/* Public Screen Route & Instructions */}
        <div className="p-5 rounded-3xl bg-white border border-[#DFE5DC] shadow-sm flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
              Public Display Route
            </span>
            <div className="pt-1">
              <code className="text-xs font-mono font-bold text-[#426C5B] bg-[#E8F0EB] px-2.5 py-1 rounded-lg block truncate">
                /display/main
              </code>
            </div>
            <p className="text-xs text-[#77817B] pt-1">
              Read-only & publicly accessible without login. Designed for LED walls, TVs, and monitors.
            </p>
          </div>

          <div className="pt-4 flex items-center gap-2">
            <Link
              href="/display/main"
              target="_blank"
              className="flex-1 text-center py-2 px-3 rounded-xl border border-[#DFE5DC] text-xs font-bold text-[#29332F] bg-[#FAFBF9] hover:bg-white transition-all"
            >
              Preview Screen
            </Link>
            <button
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/display/main`);
                showSuccess("Display URL copied to clipboard.");
              }}
              className="py-2 px-3 rounded-xl border border-[#DFE5DC] text-xs font-bold text-[#526058] hover:bg-white transition-all"
            >
              Copy URL
            </button>
          </div>
        </div>

        {/* Fullscreen Hardware Note */}
        <div className="p-5 rounded-3xl bg-white border border-[#DFE5DC] shadow-sm flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
              <Maximize2 className="h-3.5 w-3.5 text-[#426C5B]" />
              Fullscreen Presentation
            </span>
            <p className="text-xs text-[#29332F] font-semibold pt-1">
              Hardware Setup Tip:
            </p>
            <p className="text-xs text-[#77817B]">
              On display hardware (TV stick, laptop, mini PC), open <strong>/display/main</strong> and press <strong>F11</strong> or tap the <strong>Fullscreen icon</strong> in the top-right corner to hide browser toolbars.
            </p>
          </div>

          <div className="pt-4">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#426C5B] bg-[#E8F0EB] px-2.5 py-1 rounded-xl">
              <ShieldCheck className="h-3.5 w-3.5" />
              Participant Privacy Protection Verified
            </span>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* DISPLAY CONFIGURATION FORM                                           */}
      {/* ==================================================================== */}
      <div className="bg-white border border-[#DFE5DC] rounded-3xl p-5 sm:p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#EDF0EB]">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-[#426C5B]" />
            <h2 className="text-base sm:text-lg font-black text-[#29332F]">
              Display Parameters & Event Day
            </h2>
          </div>
          <span className="text-xs text-[#77817B]">Changes apply immediately to public screens</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Active Event Day Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-600 uppercase tracking-wider block">
              Default Active Event Day
            </label>
            <p className="text-xs text-[#77817B]">
              Select which festival day schedule and live competitions are featured by default on the public screen.
            </p>
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              {([1, 2, 3] as const).map((day) => {
                const dates = { 1: "17 Dec 2026", 2: "18 Dec 2026", 3: "19 Dec 2026" };
                const isSelected = settings.active_event_day === day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleUpdateSettings({ active_event_day: day })}
                    disabled={isPending}
                    className={`p-3 rounded-2xl border text-center transition-all ${
                      isSelected
                        ? "bg-[#E8F0EB] border-[#426C5B] text-[#2A5243] shadow-sm font-black"
                        : "border-[#DFE5DC] bg-[#FAFBF9] text-gray-600 hover:bg-white"
                    }`}
                  >
                    <div className="text-xs font-bold">Day {day}</div>
                    <div className="text-[11px] font-normal text-gray-500 mt-0.5">
                      {dates[day]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Schedule Rotation Interval */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-600 uppercase tracking-wider block">
              Schedule Page Rotation Interval
            </label>
            <p className="text-xs text-[#77817B]">
              Only Section C (Full Schedule) automatically rotates pages. Section A and Section B remain visible.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {[10, 15, 20, 30, 45, 60].map((sec) => {
                const isSelected = settings.schedule_rotation_seconds === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => handleUpdateSettings({ schedule_rotation_seconds: sec })}
                    disabled={isPending}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                      isSelected
                        ? "bg-[#426C5B] border-[#426C5B] text-white shadow-sm"
                        : "border-[#DFE5DC] bg-[#FAFBF9] text-gray-600 hover:bg-white"
                    }`}
                  >
                    {sec}s {sec === 20 && "(Default)"}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Standby Message */}
          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-bold text-gray-600 uppercase tracking-wider block">
              Standby / Maintenance Message
            </label>
            <Textarea
              value={settings.maintenance_message}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setSettings({ ...settings, maintenance_message: e.target.value })
              }
              rows={2}
              className="text-xs sm:text-sm rounded-xl"
              placeholder="Message shown when display is set to Standby mode..."
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() =>
                  handleUpdateSettings({ maintenance_message: settings.maintenance_message })
                }
                className="rounded-xl text-xs font-bold text-[#426C5B] border-[#426C5B]"
              >
                <Save className="h-3.5 w-3.5 mr-1" />
                Update Standby Message
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* VENUE GOOGLE MAPS LINKS & AREA DIRECTIONS (4 SEPARATE VENUES)        */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-2xl border border-[#DFE5DC] shadow-sm p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF2ED] pb-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EEF7F2] border border-[#D4E6DC] flex items-center justify-center text-[#1F6A4A] shrink-0">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#14201A]">
                Venue Google Maps Links &amp; Area Guides (All 4 Venues)
              </h2>
              <p className="text-xs text-[#6B7A72] mt-0.5 leading-relaxed max-w-2xl">
                Since the 4 competition venues are in different areas, paste each venue&apos;s own Google Maps link (dropped pin or share link)
                and area landmark notes below. Updates appear immediately on the Public Mobile Feed (<code className="font-mono">/m</code>), Live Dashboard (<code className="font-mono">/live</code>), and LED Board.
              </p>
            </div>
          </div>
          {settings.campus_maps_url && (
            <a
              href={settings.campus_maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F6A4A] bg-[#EEF7F2] hover:bg-[#DFF0E7] border border-[#CDE4D7] px-3 py-1.5 rounded-xl transition-colors"
            >
              <Navigation className="h-3.5 w-3.5" />
              Test Fallback Pin
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(venues && venues.length > 0 ? venues : FALLBACK_VENUES).map((venueMeta) => {
            const customVenueUrl = settings.venue_maps_urls?.[venueMeta.id]?.trim();
            return (
              <div key={venueMeta.id} className="space-y-2.5 bg-[#FAFBF9] border border-[#E5EBE2] rounded-xl p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#14201A]">
                    {venueMeta.venue_name}
                    {venueMeta.venue_type ? (
                      <span className="font-normal text-[#6B7A72]"> ({venueMeta.venue_type})</span>
                    ) : null}
                  </label>
                  {customVenueUrl && (
                    <a
                      href={customVenueUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-[#1F6A4A] hover:underline shrink-0"
                    >
                      Test Link <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  )}
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#526058] block">
                    Google Maps Link for {venueMeta.venue_name}
                  </span>
                  <Input
                    value={settings.venue_maps_urls?.[venueMeta.id] || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSettings((prev) => ({
                        ...prev,
                        venue_maps_urls: {
                          ...(prev.venue_maps_urls || {}),
                          [venueMeta.id]: val,
                        },
                      }));
                    }}
                    placeholder="Paste dropped-pin / share link (e.g. https://maps.app.goo.gl/...)"
                    className="rounded-lg text-xs bg-white h-8"
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#526058] block">
                    Area Landmark / Arrival Note
                  </span>
                  <Textarea
                    rows={2}
                    value={settings.venue_directions?.[venueMeta.id] || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSettings((prev) => ({
                        ...prev,
                        venue_directions: {
                          ...(prev.venue_directions || {}),
                          [venueMeta.id]: val,
                        },
                      }));
                    }}
                    placeholder="Nearest landmark, street, or parking/arrival instruction..."
                    className="rounded-lg text-xs bg-white resize-none"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-1.5 pt-2 border-t border-[#EEF2ED]">
          <label className="text-xs font-bold text-[#426C5B] uppercase tracking-wider flex items-center gap-1.5">
            <Compass className="h-3.5 w-3.5" />
            Default / Trust Office Fallback Google Maps URL (used if any venue above is left blank)
          </label>
          <Input
            value={settings.campus_maps_url || ""}
            onChange={(e) =>
              setSettings((prev) => ({ ...prev, campus_maps_url: e.target.value }))
            }
            placeholder="Paste default Google Maps Share Link or GPS URL (e.g. https://maps.app.goo.gl/...)"
            className="rounded-xl text-xs bg-[#FAFBF9]"
          />
          <p className="text-[11px] text-[#6B7A72]">
            Tip: Even if a venue isn&apos;t listed on Google Maps by name, open Google Maps at that spot -&gt; Long-press to drop a pin -&gt; Tap <strong>Share</strong> -&gt; Copy Link and paste it in that venue&apos;s box above.
          </p>
        </div>

        <div className="flex justify-end">
          <Button
            size="sm"
            disabled={isPending}
            onClick={() =>
              handleUpdateSettings({
                campus_maps_url: settings.campus_maps_url,
                venue_maps_urls: settings.venue_maps_urls,
                venue_directions: settings.venue_directions,
              })
            }
            className="rounded-xl text-xs font-bold bg-[#1F6A4A] hover:bg-[#18553B] text-white"
          >
            <Save className="h-3.5 w-3.5 mr-1.5" />
            Save All Venue Maps Links &amp; Notes
          </Button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* LIVE ANNOUNCEMENTS MANAGEMENT                                        */}
      {/* ==================================================================== */}
      <div className="bg-white border border-[#DFE5DC] rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#EDF0EB] gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#426C5B]" />
              <h2 className="text-base sm:text-lg font-black text-[#29332F]">
                Public Live Announcements
              </h2>
            </div>
            <p className="text-xs text-[#77817B] mt-0.5">
              Urgent cues, venue reporting reminders, and official notices broadcasted in the top alert ticker.
            </p>
          </div>

          <Button
            size="sm"
            onClick={() => setIsAddModalOpen(true)}
            className="rounded-xl text-xs font-bold bg-[#426C5B] text-white hover:bg-[#345749] shadow-sm self-start sm:self-auto"
          >
            <Plus className="h-4 w-4 mr-1" />
            New Announcement
          </Button>
        </div>

        {/* Announcements List */}
        {announcements.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#77817B] rounded-2xl bg-[#FAFBF9] border border-dashed border-[#DFE5DC]">
            No announcements currently in database. Click &quot;New Announcement&quot; to broadcast a message.
          </div>
        ) : (
          <div className="space-y-3">
            {announcements.map((ann) => {
              const isPublished = ann.status === "PUBLISHED";
              return (
                <div
                  key={ann.id}
                  className="p-4 rounded-2xl border border-[#EDF0EB] bg-[#FAFBF9] hover:bg-white transition-all flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        className={`text-[10px] font-black uppercase tracking-wider ${
                          ann.priority === "URGENT"
                            ? "bg-rose-600 text-white"
                            : ann.priority === "IMPORTANT"
                            ? "bg-amber-600 text-white"
                            : "bg-[#426C5B] text-white"
                        }`}
                      >
                        {ann.priority}
                      </Badge>
                      <span className="text-xs font-bold text-gray-500 font-mono">
                        {ann.announcement_code}
                      </span>
                      <span className="text-gray-300">·</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isPublished
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {ann.status}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-[#29332F]">{ann.title}</h4>
                    <p className="text-xs text-[#526058] leading-relaxed">{ann.message}</p>
                    <div className="text-[11px] text-[#77817B]">
                      Created by {ann.created_by} · Display active until{" "}
                      {new Date(ann.display_end).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleAnnStatus(ann)}
                      disabled={isPending}
                      className="text-xs rounded-xl"
                    >
                      {isPublished ? "Archive" : "Publish"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteAnnouncement(ann.id)}
                      disabled={isPending}
                      className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* NEW ANNOUNCEMENT MODAL                                               */}
      {/* ==================================================================== */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-[#29332F]">
              Create Live Announcement
            </DialogTitle>
            <DialogDescription className="text-xs text-[#77817B]">
              Broadcasted immediately on the public live display ticker.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateAnnouncement} className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Announcement Title
              </label>
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Stage 1 Participant Roll Call"
                className="rounded-xl text-xs sm:text-sm"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-600 uppercase tracking-wider block mb-1">
                Message Content
              </label>
              <Textarea
                value={newMessage}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNewMessage(e.target.value)}
                placeholder="Write the clear announcement message..."
                rows={3}
                className="rounded-xl text-xs sm:text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-600 uppercase tracking-wider block mb-1">
                  Priority
                </label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as AnnouncementPriority)}
                  className="w-full text-xs sm:text-sm rounded-xl border border-input bg-background p-2.5"
                >
                  <option value="NORMAL">NORMAL</option>
                  <option value="IMPORTANT">IMPORTANT</option>
                  <option value="URGENT">URGENT</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-600 uppercase tracking-wider block mb-1">
                  Display Duration
                </label>
                <select
                  value={newEndDays}
                  onChange={(e) => setNewEndDays(Number(e.target.value))}
                  className="w-full text-xs sm:text-sm rounded-xl border border-input bg-background p-2.5"
                >
                  <option value={1}>1 Day</option>
                  <option value={2}>2 Days</option>
                  <option value={3}>3 Days (Full Event)</option>
                </select>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-xl text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="rounded-xl text-xs bg-[#426C5B] text-white hover:bg-[#345749]"
              >
                Publish Now
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
