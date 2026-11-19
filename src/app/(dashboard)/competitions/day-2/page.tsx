"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  Calendar,
  Trophy,
  ArrowLeft,
  Search,
  Eye,
  Edit,
  MapPin,
  Users,
  ChevronLeft,
  ChevronRight,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Competition } from "@/types/competition";
import { getCompetitionsAction } from "@/lib/competitions/actions";

export default function Day2CompetitionsPage() {
  const [isPending, startTransition] = useTransition();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    startTransition(async () => {
      const res = await getCompetitionsAction({
        event_day: 2,
        query: searchQuery,
        limit: 50,
      });
      if (res.success && res.competitions) {
        setCompetitions(res.competitions);
      }
    });
  }, [searchQuery]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Link
              href="/competitions"
              className="text-xs text-ink-secondary hover:text-[#426C5B] flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="h-3 w-3" />
              All Competitions
            </Link>
            <span className="text-ink-secondary text-xs">•</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              Track: Day 2
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
            <Calendar className="h-6 w-6 text-amber-600" />
            Day 2 Competitions Track
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            18 December 2026 · Dance, Instrumental & Patriotic Music (4 Events)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/competitions/day-1">
            <Button variant="outline" size="sm" className="text-xs h-9 border-border">
              <ChevronLeft className="h-3 w-3 mr-1" />
              Day 1 Track
            </Button>
          </Link>
          <Link href="/competitions/day-3">
            <Button variant="outline" size="sm" className="text-xs h-9 border-border">
              Day 3 Track
              <ChevronRight className="h-3 w-3 ml-1" />
            </Button>
          </Link>
          <Link href="/competitions/new">
            <Button size="sm" className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-9">
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add Competition
            </Button>
          </Link>
        </div>
      </div>

      {/* Day 2 Overview Banner */}
      <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-white p-5 rounded-xl border border-amber-200/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-amber-700">
            Day 2 Official Program · 18 December 2026
          </div>
          <div className="text-base font-semibold text-ink-primary mt-1">
            Classical Solo Dance, Folk Dance, Patriotic Songs, and Group Folk Dance
          </div>
          <div className="text-xs text-ink-secondary mt-1">
            Focus: Kuchipudi, Bharatanatyam, Regional Folk Traditions, and Deshabhakti Geethalu.
          </div>
        </div>
        <div className="flex items-center gap-4 shrink-0 bg-white/80 p-3 rounded-lg border border-amber-100">
          <div className="text-center">
            <div className="text-xl font-bold text-amber-700">{competitions.length}</div>
            <div className="text-[10px] text-ink-secondary uppercase">Competitions</div>
          </div>
          <div className="h-8 w-px bg-amber-200" />
          <div className="text-center">
            <div className="text-xl font-bold text-[#426C5B]">
              {competitions.reduce((acc, c) => acc + (c.registrations_count || 0), 0)}
            </div>
            <div className="text-[10px] text-ink-secondary uppercase">Registrations</div>
          </div>
        </div>
      </div>

      {/* Competitions Grid / Table */}
      <div className="bg-white rounded-xl border border-border shadow-xs overflow-hidden">
        <div className="p-4 border-b border-border bg-[#FAFCFB] flex items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-ink-secondary" />
            <Input
              type="text"
              placeholder="Filter Day 2 competitions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs bg-white border-border"
            />
          </div>
          <div className="text-xs text-ink-secondary">
            Showing {competitions.length} Day 2 Contests
          </div>
        </div>

        <div className="divide-y divide-border">
          {competitions.map((comp) => (
            <div
              key={comp.id}
              className="p-5 hover:bg-[#F9FAF9] transition-colors flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold text-[#426C5B] px-2 py-0.5 rounded bg-soft-green/60 border border-[#829B91]/30">
                    {comp.competition_code}
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                    Day 2 · 18 Dec
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                      comp.participation_format === "INDIVIDUAL"
                        ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    {comp.participation_format}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                    {comp.status}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-ink-primary">
                    {comp.name_english}
                  </h3>
                  <div className="text-xs text-[#426C5B] font-medium font-sans">
                    {comp.name_telugu}
                  </div>
                  <p className="text-xs text-ink-secondary mt-1 max-w-2xl">
                    {comp.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  <span className="text-[11px] text-ink-secondary font-medium">Eligible:</span>
                  {comp.eligible_categories.map((cat) => (
                    <span
                      key={cat}
                      className="px-2 py-0.5 text-[10px] rounded bg-gray-100 text-gray-700 border border-gray-200"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              </div>

              {/* Right side stats & actions */}
              <div className="flex md:flex-col items-center md:items-end justify-between w-full md:w-auto gap-3 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-border">
                <div className="text-left md:text-right">
                  <div className="text-xs font-semibold text-ink-primary flex items-center md:justify-end gap-1">
                    <Users className="h-3.5 w-3.5 text-[#426C5B]" />
                    <span>{comp.registrations_count || 0} Registrations</span>
                  </div>
                  <div className="text-[11px] text-ink-secondary flex items-center md:justify-end gap-1 mt-0.5">
                    <MapPin className="h-3 w-3 text-purple-600" />
                    <span>{comp.venue_name || "Custom Venue Unassigned"}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link href={`/competitions/${comp.id}`}>
                    <Button size="sm" variant="outline" className="text-xs h-8 border-border">
                      <Eye className="h-3.5 w-3.5 mr-1 text-ink-secondary" />
                      Dossier
                    </Button>
                  </Link>
                  <Link href={`/competitions/${comp.id}/edit`}>
                    <Button size="sm" variant="ghost" className="text-xs h-8 text-ink-secondary hover:text-[#426C5B]">
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
