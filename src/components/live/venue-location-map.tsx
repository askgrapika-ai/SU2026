"use client";

import React, { useState, useEffect, useMemo } from "react";
import { VenueLiveStatus } from "@/types/live";
import { LiveStatusBadge } from "./live-status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  MapPin,
  Navigation,
  Copy,
  Check,
  ExternalLink,
  Compass,
  Map as MapIcon,
  Pencil,
  Save,
  X,
  Radio,
  Clock,
  Users,
} from "lucide-react";

interface VenueLocationMeta {
  zoneLabel: string;
  landmark: string;
  defaultQuery: string;
  // Campus map percentage coordinates (x%, y%)
  x: number;
  y: number;
}

const DEFAULT_VENUE_MAP_META: Record<string, VenueLocationMeta> = {
  "ven-agk": {
    zoneLabel: "Venue 1 • Akondi Trust Main Premises",
    landmark: "AGK Premises & Cultural Auditorium, Amalapuram",
    defaultQuery: "Amalapuram, Konaseema, Andhra Pradesh",
    x: 25,
    y: 31,
  },
  "ven-sa": {
    zoneLabel: "Venue 2 • Sponsored Area Pavilion",
    landmark: "Sponsored Area Pavilion & Seminar Hall, Amalapuram",
    defaultQuery: "Amalapuram, Andhra Pradesh 533201",
    x: 75,
    y: 31,
  },
  "ven-od": {
    zoneLabel: "Venue 3 • Open Dias Ground",
    landmark: "Open Dias Performance Ground (Award Ceremony 21 Dec)",
    defaultQuery: "Amalapuram, Konaseema, Andhra Pradesh 533201",
    x: 75,
    y: 71,
  },
  "ven-all": {
    zoneLabel: "Venue 4 • Multi-Zone Contest Halls",
    landmark: "Written Exam & Exhibition Areas (Ramayanam / BVV)",
    defaultQuery: "Amalapuram, Andhra Pradesh",
    x: 25,
    y: 71,
  },
};

const STORAGE_KEY = "bsu2026_venue_map_pins_v1";

interface VenueLocationMapProps {
  venues: VenueLiveStatus[];
  selectedDay: 1 | 2 | 3;
  campusMapsUrl?: string;
  venueMapsUrls?: Record<string, string>;
  venueDirections?: Record<string, string>;
}

export function VenueLocationMap({
  venues,
  selectedDay,
  campusMapsUrl,
  venueMapsUrls,
  venueDirections,
}: VenueLocationMapProps) {
  const [selectedVenueId, setSelectedVenueId] = useState<string>(venues[0]?.venue_id || "");
  const [mapMode, setMapMode] = useState<"CAMPUS" | "GOOGLE">("CAMPUS");
  const [customQueries, setCustomQueries] = useState<Record<string, string>>({});
  const [editingPin, setEditingPin] = useState(false);
  const [pinDraft, setPinDraft] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setCustomQueries(JSON.parse(raw));
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  useEffect(() => {
    if (venues.length > 0 && !venues.some((v) => v.venue_id === selectedVenueId)) {
      setSelectedVenueId(venues[0].venue_id);
    }
  }, [venues, selectedVenueId]);

  const activeVenue = useMemo(() => {
    return venues.find((v) => v.venue_id === selectedVenueId) || venues[0] || null;
  }, [venues, selectedVenueId]);

  const getVenueMeta = (venue: VenueLiveStatus, idx: number): VenueLocationMeta => {
    if (DEFAULT_VENUE_MAP_META[venue.venue_id]) {
      return DEFAULT_VENUE_MAP_META[venue.venue_id];
    }
    const fallbackCoords = [
      { x: 25, y: 31 },
      { x: 75, y: 31 },
      { x: 25, y: 71 },
      { x: 75, y: 71 },
      { x: 50, y: 51 },
    ];
    const pos = fallbackCoords[idx % fallbackCoords.length];
    return {
      zoneLabel: venue.venue_type || "Festival Stage Zone",
      landmark: `${venue.venue_name}, Amalapuram`,
      defaultQuery: `${venue.venue_name}, Amalapuram, Andhra Pradesh`,
      x: pos.x,
      y: pos.y,
    };
  };

  const activeMeta = activeVenue
    ? getVenueMeta(
        activeVenue,
        venues.findIndex((v) => v.venue_id === activeVenue.venue_id)
      )
    : null;

  const activeMapQuery = activeVenue
    ? customQueries[activeVenue.venue_id]?.trim() ||
      activeMeta?.defaultQuery ||
      "Amalapuram, Andhra Pradesh"
    : "Amalapuram, Andhra Pradesh";

  const hasCustomQuery = Boolean(activeVenue && customQueries[activeVenue.venue_id]?.trim());
  const perVenueSavedUrl = activeVenue ? venueMapsUrls?.[activeVenue.venue_id]?.trim() : "";

  // Extract coordinates (@lat,lng) or ?q=... from pasted Google Maps URL if available so Embed auto-centers
  const extractedUrlQuery = (() => {
    const rawUrl = perVenueSavedUrl || (!hasCustomQuery ? campusMapsUrl : "");
    if (!rawUrl) return "";
    const coordMatch = rawUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (coordMatch) return `${coordMatch[1]},${coordMatch[2]}`;
    try {
      const parsed = new URL(rawUrl);
      const qParam = parsed.searchParams.get("q") || parsed.searchParams.get("query");
      if (qParam) return qParam;
    } catch {
      // ignore invalid URL
    }
    return "";
  })();

  const googleMapsOpenUrl =
    !hasCustomQuery && perVenueSavedUrl
      ? perVenueSavedUrl
      : !hasCustomQuery && campusMapsUrl
      ? campusMapsUrl
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          activeMapQuery
        )}`;
  const googleMapsEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    (!hasCustomQuery && extractedUrlQuery) || activeMapQuery
  )}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  const handleSaveCustomPin = () => {
    if (!activeVenue) return;
    const next = { ...customQueries };
    if (pinDraft.trim()) {
      next[activeVenue.venue_id] = pinDraft.trim();
    } else {
      delete next[activeVenue.venue_id];
    }
    setCustomQueries(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
    setEditingPin(false);
  };

  const handleCopyLocation = async () => {
    if (!activeVenue) return;
    try {
      await navigator.clipboard.writeText(googleMapsOpenUrl);
      setCopiedId(activeVenue.venue_id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  if (venues.length === 0) {
    return null;
  }

  return (
    <Card className="border-slate-200 shadow-sm overflow-hidden bg-white">
      <CardHeader className="bg-slate-50 border-b border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-100 text-emerald-800">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-sm font-bold text-slate-900">
              Interactive Venue Location Map (Day {selectedDay})
            </CardTitle>
            <p className="text-xs text-slate-500">
              Click any venue pin to inspect live stage activity, campus zone, and Google Maps navigation.
            </p>
          </div>
        </div>

        {/* Campus Map vs Google Maps Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-200/70 p-1 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMapMode("CAMPUS")}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-all ${
              mapMode === "CAMPUS"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5 text-emerald-700" />
            4 Venue Areas Map
          </button>
          <button
            type="button"
            onClick={() => setMapMode("GOOGLE")}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-all ${
              mapMode === "GOOGLE"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <MapPin className="h-3.5 w-3.5 text-rose-600" />
            Google Maps Embed
          </button>
        </div>
      </CardHeader>

      <CardContent className="p-4 lg:p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT: Map Canvas (7 cols) */}
          <div className="lg:col-span-7">
            {mapMode === "CAMPUS" ? (
              <div className="relative w-full h-[340px] sm:h-[380px] rounded-2xl border-2 border-emerald-200/80 bg-gradient-to-br from-[#F4F8F5] via-[#EEF5F0] to-[#E6EFE9] overflow-hidden shadow-inner">
                {/* Campus Pathways & Gate Schematic */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none opacity-65"
                >
                  {/* Main walkway grid */}
                  <path
                    d="M 50 12 L 50 86 M 24 31 L 76 31 M 24 71 L 76 71"
                    stroke="#9FB8AB"
                    strokeWidth="1.4"
                    strokeDasharray="2.5 2"
                    fill="none"
                  />
                  {/* Central Courtyard Ring */}
                  <circle
                    cx="50"
                    cy="51"
                    r="10.5"
                    fill="#DCEADF"
                    stroke="#82A291"
                    strokeWidth="1"
                  />
                </svg>

                {/* Venue Areas Hub Marker */}
                <div className="absolute top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-900 text-white text-[10px] font-bold tracking-wide shadow-sm flex items-center gap-1.5 z-10">
                  <span>📍 4 Venue Locations • Different Areas Across Amalapuram</span>
                </div>

                {/* Central Hub Label */}
                <div className="hidden sm:flex absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center pointer-events-none z-0">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-900/80">
                    Amalapuram
                  </span>
                  <span className="text-[9px] text-emerald-800/70">4 Venues</span>
                </div>

                {/* Interactive Venue Pins */}
                {venues.map((v, idx) => {
                  const meta = getVenueMeta(v, idx);
                  const isSelected = activeVenue?.venue_id === v.venue_id;
                  const isLive = v.current_status === "LIVE";
                  const isPaused = v.current_status === "PAUSED";
                  const hasNext = v.next_competition_name !== "NO UPCOMING COMPETITION";

                  return (
                    <button
                      key={v.venue_id}
                      type="button"
                      onClick={() => {
                        setSelectedVenueId(v.venue_id);
                        setEditingPin(false);
                      }}
                      style={{ left: `${meta.x}%`, top: `${meta.y}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 group focus:outline-hidden transition-transform ${
                        isSelected ? "scale-110 z-30" : "hover:scale-105"
                      }`}
                    >
                      <div
                        className={`min-w-[125px] max-w-[165px] rounded-xl border-2 px-2.5 py-2 text-left shadow-md transition-all ${
                          isSelected
                            ? "bg-white border-[#800000] ring-4 ring-amber-300/60"
                            : isLive
                            ? "bg-white border-rose-500"
                            : isPaused
                            ? "bg-white border-amber-400"
                            : "bg-white/95 border-slate-300 hover:border-emerald-600"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="flex items-center gap-1 min-w-0">
                            <span
                              className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                                isLive
                                  ? "bg-rose-600 animate-ping"
                                  : isPaused
                                  ? "bg-amber-500"
                                  : hasNext
                                  ? "bg-emerald-600"
                                  : "bg-slate-400"
                              }`}
                            />
                            <span className="text-[11px] font-extrabold text-slate-900 truncate">
                              {v.venue_name}
                            </span>
                          </span>
                        </div>
                        <div className="mt-1 text-[10px] font-medium text-slate-600 truncate">
                          {v.current_competition_name !== "NO ACTIVE COMPETITION"
                            ? `▶ ${v.current_competition_name}`
                            : v.next_competition_name !== "NO UPCOMING COMPETITION"
                            ? `Next: ${v.next_competition_name}`
                            : "No active slot"}
                        </div>
                      </div>
                    </button>
                  );
                })}

                {/* Map Legend */}
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-white/90 backdrop-blur-xs border border-slate-200 text-[10px] font-semibold text-slate-700 z-10">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-rose-600" /> Live Stage
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-amber-500" /> Paused
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-600" /> Ready / Upcoming
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-slate-400" /> Idle
                    </span>
                  </div>
                  <span className="text-slate-500">Tap pin to navigate</span>
                </div>
              </div>
            ) : (
              <div className="w-full h-[340px] sm:h-[380px] rounded-2xl border border-slate-200 overflow-hidden bg-slate-100 relative">
                <iframe
                  title={`Map for ${activeVenue?.venue_name || "Venue"}`}
                  src={googleMapsEmbedUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
          </div>

          {/* RIGHT: Selected Venue Inspector & Navigation Controls (5 cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            {activeVenue && activeMeta && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4 h-full flex flex-col justify-between">
                <div className="space-y-3">
                  {/* Venue Selector Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {venues.map((v) => (
                      <button
                        key={v.venue_id}
                        type="button"
                        onClick={() => {
                          setSelectedVenueId(v.venue_id);
                          setEditingPin(false);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all border ${
                          activeVenue.venue_id === v.venue_id
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {v.venue_name}
                      </button>
                    ))}
                  </div>

                  {/* Active Venue Header */}
                  <div className="flex items-start justify-between gap-2 pt-1 border-t border-slate-200">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-[#800000]" />
                        {activeVenue.venue_name}
                      </h3>
                      <p className="text-xs font-medium text-slate-600 mt-0.5">
                        {activeMeta.zoneLabel}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {activeMeta.landmark}
                      </p>
                      {venueDirections?.[activeVenue.venue_id] && (
                        <p className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200/80 rounded-lg px-2.5 py-1.5 mt-2">
                          <span className="font-bold">Area &amp; Directions: </span>
                          {venueDirections[activeVenue.venue_id]}
                        </p>
                      )}
                    </div>
                    <LiveStatusBadge status={activeVenue.current_status} />
                  </div>

                  {/* Live Stage Status Inside Selected Pin */}
                  <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-500 uppercase text-[10px] flex items-center gap-1">
                        <Radio className="h-3 w-3 text-rose-600" /> Current Status
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {activeVenue.completed_sessions_today}/{activeVenue.total_sessions_today} Sessions Done
                      </span>
                    </div>
                    <div className="font-bold text-slate-900">
                      {activeVenue.current_competition_name}
                    </div>
                    {activeVenue.next_competition_name !== "NO UPCOMING COMPETITION" && (
                      <div className="text-[11px] text-indigo-700 flex items-center gap-1 pt-1 border-t border-slate-100">
                        <Clock className="h-3 w-3" />
                        <span>
                          Next: <strong>{activeVenue.next_competition_name}</strong>
                          {activeVenue.next_start_time ? ` (${activeVenue.next_start_time})` : ""}
                        </span>
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      <span>
                        {activeVenue.venue_type} • Capacity: {activeVenue.capacity || 250}
                      </span>
                    </div>
                  </div>

                  {/* Custom Google Maps Coordinates / Query Editor */}
                  <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        GPS / Google Maps Pin Query
                      </span>
                      {!editingPin && (
                        <button
                          type="button"
                          onClick={() => {
                            setPinDraft(customQueries[activeVenue.venue_id] || activeMapQuery);
                            setEditingPin(true);
                          }}
                          className="text-[11px] font-semibold text-emerald-700 hover:underline flex items-center gap-1"
                        >
                          <Pencil className="h-3 w-3" /> Edit Pin
                        </button>
                      )}
                    </div>

                    {editingPin ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={pinDraft}
                          onChange={(e) => setPinDraft(e.target.value)}
                          placeholder="e.g. 16.5775, 82.0031 or Exact Hall Address"
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-600"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleSaveCustomPin}
                            className="px-2.5 py-1 rounded-md bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                          >
                            <Save className="h-3 w-3" /> Save Pin
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPin(false)}
                            className="px-2.5 py-1 rounded-md border border-slate-200 text-slate-600 text-xs font-semibold flex items-center gap-1"
                          >
                            <X className="h-3 w-3" /> Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs font-mono text-slate-700 break-words bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
                        {activeMapQuery}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons: Navigate + Copy Share Link */}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <a
                    href={googleMapsOpenUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1"
                  >
                    <Button
                      type="button"
                      className="w-full bg-[#800000] hover:bg-[#5c0000] text-amber-100 text-xs font-bold gap-1.5"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      Open in Google Maps
                      <ExternalLink className="h-3 w-3 opacity-80" />
                    </Button>
                  </a>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopyLocation}
                    className="border-slate-300 text-xs font-bold gap-1.5"
                  >
                    {copiedId === activeVenue.venue_id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Link
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
