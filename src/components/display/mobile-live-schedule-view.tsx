"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Clock,
  Radio,
  Calendar,
  Building,
  Volume2,
  Sparkles,
  ArrowRight,
  Flame,
  CheckCircle2,
  Share2,
  RefreshCw,
  QrCode,
  MapPin,
  Navigation,
  Compass,
  ChevronRight,
  Phone,
  AlertCircle,
  Trophy,
  Award,
} from "lucide-react";
import {
  PublicDisplayPayload,
  PublicLiveCompetition,
  PublicUpcomingCompetition,
  PublicCompletedCompetition,
  PublicScheduleEntry,
} from "@/types/display";

interface MobileLiveScheduleViewProps {
  initialData: PublicDisplayPayload;
}

export function MobileLiveScheduleView({ initialData }: MobileLiveScheduleViewProps) {
  const [data, setData] = useState<PublicDisplayPayload>(initialData);
  const [selectedDay, setSelectedDay] = useState<1 | 2 | 3>(
    initialData.settings?.active_event_day || 1
  );
  const [currentTimeIST, setCurrentTimeIST] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [selectedVenueId, setSelectedVenueId] = useState<string>(
    initialData.venueStatuses?.[0]?.venue_id || "ven-agk"
  );

  const jumpToVenueMap = useCallback(
    (venueNameOrId: string) => {
      const venues = data.venueStatuses || [];
      const match = venues.find(
        (v) =>
          v.venue_id === venueNameOrId ||
          v.venue_name.toLowerCase() === venueNameOrId.toLowerCase()
      );
      if (match) {
        setSelectedVenueId(match.venue_id);
      }
      if (typeof document !== "undefined") {
        const el = document.getElementById("campus-wayfinding");
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [data.venueStatuses]
  );

  // Live IST Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeIST(
        now.toLocaleTimeString("en-US", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch updated data from API
  const fetchLiveData = useCallback(async (dayToFetch: 1 | 2 | 3, showIndicator = false) => {
    if (showIndicator) setIsRefreshing(true);
    try {
      const res = await fetch(`/api/display/live-data?day=${dayToFetch}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const payload: PublicDisplayPayload = await res.json();
        setData(payload);
        const now = new Date();
        setLastUpdatedTime(
          now.toLocaleTimeString("en-US", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })
        );
      }
    } catch (err) {
      console.error("Error refreshing mobile live data:", err);
    } finally {
      if (showIndicator) setIsRefreshing(false);
    }
  }, []);

  // Auto-poll every 12 seconds
  useEffect(() => {
    const pollInterval = setInterval(() => {
      fetchLiveData(selectedDay, false);
    }, 12000);

    return () => clearInterval(pollInterval);
  }, [selectedDay, fetchLiveData]);

  // Handle Day Switch
  const handleDayChange = (day: 1 | 2 | 3) => {
    setSelectedDay(day);
    fetchLiveData(day, true);
  };

  // WhatsApp Share Handler
  const handleShareWhatsApp = () => {
    const url = typeof window !== "undefined" ? window.location.href : "https://akonditrust.com";
    const text = `🔴 Live Stage Schedule - Bharatiya Samskruti Utsav 2026 by Akondi Trust.\nCheck current ongoing competitions and stage timings on your phone:\n${url}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
  };

  // Copy Link Handler
  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  // Extract live competitions for the active day
  const liveEvents = data.liveCompetitions || [];
  const upcomingEvents = (data.upcomingCompetitions || []).slice(0, 3);
  const scheduleList = data.schedule || [];
  const activeAnnouncements = (data.announcements || []).filter((a) => a.status === "PUBLISHED");

  const dayDateLabel =
    selectedDay === 1
      ? "Day 1 • 17 Dec 2026 (Thursday)"
      : selectedDay === 2
      ? "Day 2 • 18 Dec 2026 (Friday)"
      : "Day 3 • 19 Dec 2026 (Saturday)";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16 font-sans antialiased">
      {/* ========================================================================= */}
      {/* 1. TOP MOBILE HEADER */}
      {/* ========================================================================= */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-[#800000] via-[#5c0000] to-[#3a0000] text-white shadow-md border-b border-amber-500/30">
        <div className="max-w-md mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-amber-400 text-[#800000] font-black flex items-center justify-center text-sm shadow-xs border border-white/40">
                ఓం
              </div>
              <div>
                <h1 className="text-sm font-black tracking-tight font-telugu leading-tight text-amber-200">
                  భారతీయ సంస్కృతి ఉత్సవ్ 2026
                </h1>
                <p className="text-[10px] text-amber-100/80 font-medium tracking-wide">
                  ఆకొండి సింహాచలం పబ్లిక్ ట్రస్ట్ • Live Feed
                </p>
              </div>
            </div>

            {/* LIVE PULSING INDICATOR & CLOCK */}
            <div className="text-right flex flex-col items-end">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/40 border border-emerald-400/40 text-[10px] font-bold text-emerald-300">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span>LIVE</span>
              </div>
              <div className="text-[11px] font-mono font-bold text-amber-200 mt-0.5">
                {currentTimeIST || "IST"}
              </div>
            </div>
          </div>

          {/* DAY SELECTOR PILLS */}
          <div className="grid grid-cols-3 gap-1.5 mt-3 pt-2.5 border-t border-white/10">
            {[
              { day: 1, label: "Day 1", date: "17 Dec" },
              { day: 2, label: "Day 2", date: "18 Dec" },
              { day: 3, label: "Day 3", date: "19 Dec" },
            ].map((d) => (
              <button
                key={d.day}
                onClick={() => handleDayChange(d.day as any)}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all text-center flex flex-col items-center justify-center ${
                  selectedDay === d.day
                    ? "bg-amber-400 text-slate-950 shadow-sm"
                    : "bg-white/10 text-white/80 hover:bg-white/20"
                }`}
              >
                <span>{d.label}</span>
                <span className="text-[10px] font-normal opacity-90">{d.date}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. MAIN CONTINUOUS FEED */}
      {/* ========================================================================= */}
      <main className="max-w-md mx-auto px-4 py-4 space-y-4">
        {/* SYNC STATUS STRIP */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 bg-white px-3 py-1.5 rounded-lg border border-slate-200/80 shadow-2xs">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#426C5B]" />
            <span className="font-semibold text-slate-700">{dayDateLabel}</span>
          </div>
          <button
            onClick={() => fetchLiveData(selectedDay, true)}
            disabled={isRefreshing}
            className="flex items-center gap-1 font-bold text-[#426C5B] hover:text-[#345749]"
          >
            <RefreshCw className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>{isRefreshing ? "Updating..." : "Refresh"}</span>
          </button>
        </div>

        {/* TRUST ANNOUNCEMENT BANNER (IF ANY) */}
        {activeAnnouncements.length > 0 && (
          <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white p-3 rounded-xl shadow-xs space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-950">
              <Volume2 className="h-3.5 w-3.5" />
              <span>Official Festival Announcement</span>
            </div>
            <p className="text-xs font-bold leading-relaxed">{activeAnnouncements[0].message}</p>
          </div>
        )}

        {/* ======================================================================= */}
        {/* SECTION A: 🔴 LIVE ON STAGE RIGHT NOW */}
        {/* ======================================================================= */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-600 animate-pulse"></span>
              <span>Live on Stage Now</span>
            </h2>
            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
              {liveEvents.length} Active Stage{liveEvents.length === 1 ? "" : "s"}
            </span>
          </div>

          {liveEvents.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-xl p-4 text-center space-y-1 shadow-2xs">
              <Sparkles className="h-5 w-5 text-amber-500 mx-auto mb-1" />
              <p className="text-xs font-bold text-slate-700">Stages are between sessions</p>
              <p className="text-[11px] text-slate-500">
                The next competition session will begin shortly. See upcoming schedule below.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {liveEvents.map((live) => (
                <div
                  key={live.schedule_id}
                  className="bg-white rounded-xl border-2 border-rose-500/80 shadow-sm p-4 relative overflow-hidden"
                >
                  {/* Top stage header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-600 text-white uppercase tracking-wider">
                        <Flame className="h-3 w-3 fill-current" />
                        Stage In Progress
                      </span>
                      <h3 className="text-base font-black text-slate-950 pt-1 leading-snug">
                        {live.competition_name_english}
                      </h3>
                      <p className="text-xs font-bold text-[#800000] font-telugu">
                        {live.competition_name_telugu}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <button
                        type="button"
                        onClick={() => jumpToVenueMap(live.venue_name)}
                        title="See walking directions to this stage"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                      >
                        <MapPin className="h-3 w-3 text-[#426C5B]" />
                        <span>{live.venue_name}</span>
                      </button>
                    </div>
                  </div>

                  {/* Stage timings footer */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <div className="flex items-center gap-1 font-medium">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span>Slot: {live.scheduled_start_time || "Morning"}</span>
                    </div>
                    <span className="font-bold text-emerald-700 text-[11px] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Performance Active
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ======================================================================= */}
        {/* SECTION B: ⏳ UP NEXT / STARTING SOON */}
        {/* ======================================================================= */}
        {upcomingEvents.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-600" />
              <span>Starting Soon (Up Next)</span>
            </h2>

            <div className="grid grid-cols-1 gap-2">
              {upcomingEvents.map((up) => (
                <div
                  key={up.schedule_id}
                  className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                        {up.scheduled_start_time}
                      </span>
                      <button
                        type="button"
                        onClick={() => jumpToVenueMap(up.venue_name)}
                        className="text-xs text-[#426C5B] hover:underline flex items-center gap-1 truncate cursor-pointer"
                      >
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{up.venue_name}</span>
                      </button>
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 truncate">
                      {up.competition_name_english}
                    </h4>
                    <p className="text-[11px] text-slate-500 font-telugu truncate">
                      {up.competition_name_telugu}
                    </p>
                  </div>

                  <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded shrink-0">
                    Scheduled
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ======================================================================= */}
        {/* SECTION: 🏆 OFFICIAL WINNERS ANNOUNCED */}
        {/* ======================================================================= */}
        {data.winners && data.winners.length > 0 && (
          <section className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                <span>🏆 Official Winners Announced ({data.winners.length})</span>
              </h2>
              <span className="text-[10px] font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                Ceremony: 21 Dec
              </span>
            </div>

            <div className="bg-gradient-to-br from-amber-50 via-white to-orange-50/40 rounded-xl border border-amber-300/80 p-3 shadow-2xs space-y-2">
              {data.winners.map((w) => (
                <div
                  key={w.id}
                  className="bg-white p-2.5 rounded-lg border border-amber-200/80 shadow-2xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 inline-flex items-center gap-1">
                        <Award className="w-3 h-3 text-amber-600" />
                        {w.prize_title_english}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-[#800000] bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                        {w.token_number}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {w.category_name}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 truncate mt-1">
                      {w.student_name}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate flex items-center gap-1">
                      <Building className="w-2.5 h-2.5 shrink-0" />
                      <span>{w.institution_name}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] font-bold text-[#800000]">
                      {w.competition_name_english}
                    </div>
                    <div className="text-[10px] font-telugu text-slate-500">
                      {w.competition_name_telugu}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ======================================================================= */}
        {/* SECTION C: 📅 FULL TODAY'S CONTINUOUS TIMELINE */}
        {/* ======================================================================= */}
        <section className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#426C5B]" />
              <span>Full Day Schedule</span>
            </h2>
            <span className="text-[10px] text-slate-500 font-medium">
              {scheduleList.length} Competitions
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs divide-y divide-slate-100 overflow-hidden">
            {scheduleList.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No schedule entries for this day.
              </div>
            ) : (
              scheduleList.map((entry, idx) => {
                const isItemLive = entry.execution_status === "LIVE";
                const isItemCompleted = entry.execution_status === "COMPLETED";

                return (
                  <div
                    key={entry.schedule_id || idx}
                    className={`p-3.5 transition-colors ${
                      isItemLive ? "bg-rose-50/40" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 flex-1">
                        {/* Time & Venue */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-black text-slate-900 font-mono bg-slate-100 px-2 py-0.5 rounded">
                            {entry.scheduled_start_time} - {entry.scheduled_end_time}
                          </span>
                          <button
                            type="button"
                            onClick={() => jumpToVenueMap(entry.venue_name)}
                            className="text-xs font-semibold text-[#426C5B] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <MapPin className="h-3 w-3" />
                            {entry.venue_name}
                          </button>
                        </div>

                        {/* Title */}
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 leading-tight">
                            {entry.competition_name_english}
                          </h4>
                          <p className="text-xs text-[#800000] font-telugu">
                            {entry.competition_name_telugu}
                          </p>
                        </div>

                        {/* Category */}
                        {entry.category && (
                          <div className="text-[10px] text-slate-500">
                            Category: {entry.category}
                          </div>
                        )}
                      </div>

                      {/* Status Badge */}
                      <div className="shrink-0 text-right">
                        {isItemLive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-600 text-white animate-pulse">
                            🔴 LIVE
                          </span>
                        ) : isItemCompleted ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            Completed
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            Scheduled
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* ======================================================================= */}
        {/* SECTION C.5: 📍 WHERE TO GO — CAMPUS STAGE MAP & WALKING DIRECTIONS     */}
        {/* ======================================================================= */}
        {(() => {
          const venues = data.venueStatuses || [];
          const activeVenue =
            venues.find((v) => v.venue_id === selectedVenueId) || venues[0];
          const directionsMap = data.settings?.venue_directions || {};
          const campusMapsUrl =
            data.settings?.campus_maps_url ||
            "https://www.google.com/maps/search/?api=1&query=Amalapuram,+Andhra+Pradesh+533201";

          const pinLayout: Record<
            string,
            { zone: string; coords: string; shortTag: string }
          > = {
            "ven-agk": {
              zone: "Akondi Trust Main Premises",
              coords: "Venue 1 • Cultural Auditorium",
              shortTag: "Auditorium",
            },
            "ven-sa": {
              zone: "Sponsored Area Pavilion",
              coords: "Venue 2 • Seminar & Canopy Wing",
              shortTag: "Pavilion",
            },
            "ven-od": {
              zone: "Open Dias Performance Ground",
              coords: "Venue 3 • Open Stage & Ceremony",
              shortTag: "Open Stage",
            },
            "ven-all": {
              zone: "Written / Exhibition Areas",
              coords: "Venue 4 • Multiple Contest Halls",
              shortTag: "All Areas",
            },
          };

          const currentDir =
            (activeVenue && directionsMap[activeVenue.venue_id]) ||
            "Tap the button below to open this venue in Google Maps.";
          const meta =
            (activeVenue && pinLayout[activeVenue.venue_id]) || {
              zone: "Festival Competition Venue",
              coords: "Amalapuram Venue Area",
              shortTag: "Venue",
            };

          return (
            <section
              id="campus-wayfinding"
              className="bg-white rounded-xl border border-emerald-200 p-4 shadow-sm space-y-3 scroll-mt-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-xs font-black uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                    <Compass className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Where to Go — 4 Venue Locations</span>
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Competitions run across 4 different venues. Tap any venue to open Google Maps directions.
                  </p>
                </div>
                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full shrink-0">
                  4 Separate Venues
                </span>
              </div>

              {/* 4 Separate Venue Selector Cards */}
              <div className="rounded-xl border border-slate-200 bg-gradient-to-b from-[#F5F8F4] to-[#EBF2EA] p-3 space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <span>Select Competition Venue</span>
                  <span className="text-emerald-700">Amalapuram Areas</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {venues.map((v) => {
                    const isSelected = activeVenue?.venue_id === v.venue_id;
                    const isLive = v.status === "LIVE";
                    const hasVenuePin = Boolean(data.settings?.venue_maps_urls?.[v.venue_id]?.trim());
                    const vMeta = pinLayout[v.venue_id] || {
                      zone: "Festival Venue",
                      coords: "Separate Area",
                      shortTag: "Venue",
                    };
                    return (
                      <button
                        key={v.venue_id}
                        type="button"
                        onClick={() => setSelectedVenueId(v.venue_id)}
                        className={`text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-white border-emerald-600 ring-2 ring-emerald-500/20 shadow-xs"
                            : "bg-white/80 border-slate-200 hover:bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-black text-slate-900 truncate">
                            {v.venue_name}
                          </span>
                          {isLive ? (
                            <span className="inline-flex h-2 w-2 rounded-full bg-rose-600 animate-pulse shrink-0" />
                          ) : (
                            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500/60 shrink-0" />
                          )}
                        </div>
                        <div className="text-[10px] font-semibold text-[#426C5B] mt-0.5 truncate">
                          {vMeta.shortTag} • {hasVenuePin ? "Pin Ready" : v.venue_code}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                          {vMeta.coords}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Venue Area & Arrival Details */}
              {activeVenue && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-950">
                      {activeVenue.venue_name}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        activeVenue.status === "LIVE"
                          ? "bg-rose-100 text-rose-700 border border-rose-200"
                          : "bg-white text-emerald-800 border border-emerald-200"
                      }`}
                    >
                      {activeVenue.status === "LIVE"
                        ? "LIVE NOW"
                        : activeVenue.status === "UPCOMING"
                        ? "UPCOMING"
                        : "VENUE READY"}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-emerald-900">
                    {meta.zone}
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed bg-white/90 p-2 rounded-lg border border-emerald-100">
                    <strong>Area &amp; Directions:</strong> {currentDir}
                  </p>
                  {activeVenue.current_competition &&
                    activeVenue.current_competition !== "No Active Session" && (
                      <p className="text-[11px] text-rose-700 font-semibold">
                        Happening now: {activeVenue.current_competition}
                      </p>
                    )}
                  {(!activeVenue.current_competition ||
                    activeVenue.current_competition === "No Active Session") &&
                    activeVenue.next_competition &&
                    activeVenue.next_competition !== "End of Schedule" && (
                      <p className="text-[11px] text-amber-800 font-semibold">
                        Next up ({activeVenue.scheduled_time || "Soon"}):{" "}
                        {activeVenue.next_competition}
                      </p>
                    )}
                </div>
              )}

              {/* Venue-Specific or Campus Gate Google Maps Navigation Button */}
              {(() => {
                const specificVenueUrl =
                  activeVenue && data.settings?.venue_maps_urls?.[activeVenue.venue_id]?.trim();
                const targetMapsHref = specificVenueUrl || campusMapsUrl;
                const buttonLabel = specificVenueUrl
                  ? `Open ${activeVenue.venue_name} in Google Maps`
                  : `Open Amalapuram Directions in Google Maps`;
                return (
                  <div className="pt-1 space-y-1.5">
                    <a
                      href={targetMapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold bg-[#1F6A4A] hover:bg-[#175339] text-white shadow-xs transition-colors"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      <span>{buttonLabel}</span>
                    </a>
                    <p className="text-[10px] text-center text-slate-500">
                      {specificVenueUrl
                        ? `Direct Google Maps pin configured for ${activeVenue.venue_name}.`
                        : "Each venue is in a different area — paste individual Google Maps pins in Display Settings."}
                    </p>
                  </div>
                );
              })()}
            </section>
          );
        })()}

        {/* ======================================================================= */}
        {/* SECTION D: QUICK UTILITIES & SHARING */}
        {/* ======================================================================= */}
        <section className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">Share with Parents & Teachers</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs flex items-center gap-1 transition-all"
              >
                <Share2 className="h-3 w-3" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="px-2.5 py-1.5 text-xs font-bold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all"
              >
                {copiedLink ? "Copied! ✓" : "Copy Link"}
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <Phone className="h-3 w-3 text-slate-400" />
              <span>Desk: 08856-231122</span>
            </span>
            <Link
              href="/display/qr"
              className="text-[#426C5B] font-bold hover:underline flex items-center gap-1"
            >
              <QrCode className="h-3 w-3" />
              <span>View QR Code Poster</span>
            </Link>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="text-center text-[10px] text-slate-400 space-y-1 pt-2">
          <p className="font-semibold text-slate-500">
            భారతీయ సంస్కృతి ఉత్సవ్ 2026 • Akondi Simhachalam Public Trust
          </p>
          <p>Real-Time Stage Operations Management</p>
        </footer>
      </main>
    </div>
  );
}
