"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  Trophy,
  Plus,
  Search,
  Filter,
  Download,
  Calendar,
  Building,
  Users,
  CheckCircle2,
  AlertCircle,
  Eye,
  Edit,
  RotateCcw,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Layers,
  MapPin,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Competition,
  CompetitionFilterParams,
  CompetitionStatus,
  ParticipationFormat,
} from "@/types/competition";
import {
  getCompetitionsAction,
  toggleCompetitionStatusAction,
  getVenuesAction,
} from "@/lib/competitions/actions";
import { StudentCategoryName } from "@/types/student";

const CATEGORY_OPTIONS: StudentCategoryName[] = [
  "Sub Juniors",
  "Juniors - 1",
  "Juniors - 2",
  "Seniors",
  "Super Seniors",
];

export default function CompetitionsDirectoryPage() {
  const [isPending, startTransition] = useTransition();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState<"ALL" | "DAY1" | "DAY2" | "DAY3" | "ACTIVE" | "INACTIVE">("ALL");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedFormat, setSelectedFormat] = useState<string>("ALL");
  const [availableVenues, setAvailableVenues] = useState<Array<{ id: string; venue_name: string }>>([]);
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Quick stats computed
  const [stats, setStats] = useState({
    total: 14,
    day1: 5,
    day2: 4,
    day3: 5,
    active: 14,
    venuesAssigned: 0,
  });

  const loadCompetitions = (customPage = page, customTab = activeTab) => {
    startTransition(async () => {
      let dayFilter: 1 | 2 | 3 | "ALL" = "ALL";
      let statusFilter: CompetitionStatus | "ALL" = "ALL";
      let isActiveFilter: boolean | "ALL" = "ALL";

      if (customTab === "DAY1") dayFilter = 1;
      if (customTab === "DAY2") dayFilter = 2;
      if (customTab === "DAY3") dayFilter = 3;
      if (customTab === "ACTIVE") isActiveFilter = true;
      if (customTab === "INACTIVE") isActiveFilter = false;

      const params: CompetitionFilterParams = {
        query: searchQuery,
        event_day: dayFilter,
        category: selectedCategory !== "ALL" ? (selectedCategory as StudentCategoryName) : "ALL",
        participation_format: selectedFormat !== "ALL" ? (selectedFormat as ParticipationFormat) : "ALL",
        is_active: isActiveFilter,
        page: customPage,
        limit: 10,
        sort_by: "competition_code",
        sort_direction: "asc",
      };

      const res = await getCompetitionsAction(params);
      if (res.success && res.competitions) {
        setCompetitions(res.competitions);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setPage(res.page);
      }

      // Also compute stats from all
      const allRes = await getCompetitionsAction({ limit: 100 });
      if (allRes.success && allRes.competitions) {
        const all = allRes.competitions;
        setStats({
          total: all.length,
          day1: all.filter((c) => c.event_day === 1).length,
          day2: all.filter((c) => c.event_day === 2).length,
          day3: all.filter((c) => c.event_day === 3).length,
          active: all.filter((c) => c.is_active).length,
          venuesAssigned: all.filter((c) => c.venue_id).length,
        });
      }
    });
  };

  useEffect(() => {
    // Load venues for filter
    getVenuesAction().then((vRes) => {
      if (vRes.success && vRes.venues) {
        setAvailableVenues(vRes.venues.map((v) => ({ id: v.id, venue_name: v.venue_name })));
      }
    });
  }, []);

  useEffect(() => {
    loadCompetitions(1, activeTab);
  }, [searchQuery, selectedCategory, selectedFormat, activeTab]);

  const handleToggleStatus = async (comp: Competition) => {
    const nextStatus: CompetitionStatus = comp.is_active ? "CANCELLED" : "SCHEDULED";
    const nextActive = !comp.is_active;
    const res = await toggleCompetitionStatusAction(comp.id, nextStatus, nextActive);
    if (res.success) {
      setActionMessage({
        type: "success",
        text: `Competition ${comp.name_english} (${comp.competition_code}) is now ${nextActive ? "Active" : "Inactive"}.`,
      });
      loadCompetitions(page, activeTab);
      setTimeout(() => setActionMessage(null), 4000);
    } else {
      setActionMessage({
        type: "error",
        text: res.error || "Failed to toggle competition status.",
      });
    }
  };

  const handleExportCSV = () => {
    startTransition(async () => {
      const res = await getCompetitionsAction({ limit: 100 });
      if (!res.success || !res.competitions) return;

      const headers = [
        "Competition Code",
        "Telugu Name",
        "English Name",
        "Event Day",
        "Event Date",
        "Format",
        "Eligible Categories",
        "Assigned Venue",
        "Status",
        "Registrations",
        "Students",
        "Teams",
        "Coordinators",
      ];

      const rows = res.competitions.map((c) => [
        c.competition_code,
        `"${c.name_telugu}"`,
        `"${c.name_english}"`,
        `Day ${c.event_day}`,
        c.event_date,
        c.participation_format,
        `"${c.eligible_categories.join(", ")}"`,
        `"${c.venue_name || "Not Assigned"}"`,
        c.status,
        c.registrations_count || 0,
        c.students_count || 0,
        c.teams_count || 0,
        c.coordinators_count || 0,
      ]);

      const csvContent =
        "data:text/csv;charset=utf-8," +
        [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `Competitions_Catalog_Utsav_2026_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-soft-green text-[#426C5B] border border-[#829B91]/30">
              Phase 7: Competition Master Catalog
            </span>
            <span className="text-xs text-ink-secondary">17, 18 & 19 December 2026</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
            <Trophy className="h-6 w-6 text-[#426C5B]" />
            Competition Management
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Manage the 14 core cultural competitions, custom venue assignments, eligibility rules, and event day tracks.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="border-border text-ink-primary hover:bg-[#F0F3F1] text-xs h-9"
          >
            <Download className="mr-1.5 h-3.5 w-3.5 text-ink-secondary" />
            Export Catalog
          </Button>
          <Link href="/competitions/eligibility">
            <Button
              variant="outline"
              size="sm"
              className="border-[#829B91]/40 text-[#426C5B] hover:bg-soft-green/50 text-xs h-9"
            >
              <Layers className="mr-1.5 h-3.5 w-3.5" />
              Eligibility Matrix
            </Button>
          </Link>
          <Link href="/competitions/venues">
            <Button
              variant="outline"
              size="sm"
              className="border-[#829B91]/40 text-[#426C5B] hover:bg-soft-green/50 text-xs h-9"
            >
              <MapPin className="mr-1.5 h-3.5 w-3.5" />
              Custom Venues
            </Button>
          </Link>
          <Link href="/competitions/new">
            <Button
              size="sm"
              className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-9 shadow-xs"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add Competition
            </Button>
          </Link>
        </div>
      </div>

      {/* Action Notification */}
      {actionMessage && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
            actionMessage.type === "success"
              ? "bg-[#F0F8F4] border-[#829B91]/40 text-[#2D5A46]"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {actionMessage.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#426C5B]" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Metric Cards Banner */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-[11px] mb-1">
            <span>Total Catalog</span>
            <Trophy className="h-3.5 w-3.5 text-[#426C5B]" />
          </div>
          <div className="text-xl font-bold text-ink-primary">{stats.total}</div>
          <div className="text-[10px] text-ink-secondary mt-0.5">14 Official Contests</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-[11px] mb-1">
            <span>Day 1 Track</span>
            <Calendar className="h-3.5 w-3.5 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-blue-700">{stats.day1}</div>
          <div className="text-[10px] text-ink-secondary mt-0.5">17 Dec 2026</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-[11px] mb-1">
            <span>Day 2 Track</span>
            <Calendar className="h-3.5 w-3.5 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-amber-700">{stats.day2}</div>
          <div className="text-[10px] text-ink-secondary mt-0.5">18 Dec 2026</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-[11px] mb-1">
            <span>Day 3 Track</span>
            <Calendar className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-emerald-700">{stats.day3}</div>
          <div className="text-[10px] text-ink-secondary mt-0.5">19 Dec 2026</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-[11px] mb-1">
            <span>Active Status</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
          </div>
          <div className="text-xl font-bold text-green-700">{stats.active}</div>
          <div className="text-[10px] text-ink-secondary mt-0.5">Ready for Entry</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-[11px] mb-1">
            <span>Venues Linked</span>
            <MapPin className="h-3.5 w-3.5 text-purple-600" />
          </div>
          <div className="text-xl font-bold text-purple-700">{stats.venuesAssigned}</div>
          <div className="text-[10px] text-ink-secondary mt-0.5">Custom Venues</div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-xl border border-border shadow-xs overflow-hidden">
        {/* Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-border px-4 pt-3 flex-wrap gap-2">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveTab("ALL")}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                activeTab === "ALL"
                  ? "border-[#426C5B] text-[#426C5B] font-semibold"
                  : "border-transparent text-ink-secondary hover:text-ink-primary"
              }`}
            >
              All Competitions ({stats.total})
            </button>
            <button
              onClick={() => setActiveTab("DAY1")}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                activeTab === "DAY1"
                  ? "border-blue-600 text-blue-700 font-semibold"
                  : "border-transparent text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Day 1 · 17 Dec ({stats.day1})
            </button>
            <button
              onClick={() => setActiveTab("DAY2")}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                activeTab === "DAY2"
                  ? "border-amber-600 text-amber-700 font-semibold"
                  : "border-transparent text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Day 2 · 18 Dec ({stats.day2})
            </button>
            <button
              onClick={() => setActiveTab("DAY3")}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                activeTab === "DAY3"
                  ? "border-emerald-600 text-emerald-700 font-semibold"
                  : "border-transparent text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Day 3 · 19 Dec ({stats.day3})
            </button>
            <button
              onClick={() => setActiveTab("ACTIVE")}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                activeTab === "ACTIVE"
                  ? "border-green-600 text-green-700 font-semibold"
                  : "border-transparent text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Active ({stats.active})
            </button>
          </div>

          <div className="flex items-center gap-2 pb-2">
            <Link
              href="/competitions/reports"
              className="text-xs text-[#426C5B] hover:underline flex items-center gap-1"
            >
              <FileSpreadsheet className="h-3 w-3" />
              View Reports
            </Link>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="p-4 border-b border-border bg-[#FAFCFB] flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-ink-secondary" />
            <Input
              type="text"
              placeholder="Search code, Telugu or English name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs bg-white border-border"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-9 text-xs rounded-md border border-border bg-white px-2.5 text-ink-primary focus:outline-none focus:ring-1 focus:ring-[#829B91]"
            >
              <option value="ALL">All Categories</option>
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Format Filter */}
            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="h-9 text-xs rounded-md border border-border bg-white px-2.5 text-ink-primary focus:outline-none focus:ring-1 focus:ring-[#829B91]"
            >
              <option value="ALL">All Formats</option>
              <option value="INDIVIDUAL">Individual</option>
              <option value="GROUP">Group</option>
              <option value="BOTH">Both (Indiv / Group)</option>
            </select>

            {/* Reset Filter Button */}
            {(searchQuery || selectedCategory !== "ALL" || selectedFormat !== "ALL") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("ALL");
                  setSelectedFormat("ALL");
                }}
                className="h-9 text-xs text-ink-secondary hover:text-ink-primary px-2"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Competitions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-ink-primary border-collapse">
            <thead>
              <tr className="border-b border-border bg-[#F5F7F6] text-ink-secondary font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Competition Name</th>
                <th className="py-3 px-4">Day & Date</th>
                <th className="py-3 px-4">Format</th>
                <th className="py-3 px-4">Eligible Categories</th>
                <th className="py-3 px-4">Custom Venue</th>
                <th className="py-3 px-4 text-center">Registrations</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isPending && competitions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-ink-secondary">
                    Loading competition records...
                  </td>
                </tr>
              ) : competitions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-ink-secondary">
                    <Trophy className="h-8 w-8 mx-auto mb-2 text-[#829B91]/60" />
                    <p className="font-medium text-ink-primary">No competitions found</p>
                    <p className="text-[11px] mt-1">Try adjusting your search or category filters.</p>
                  </td>
                </tr>
              ) : (
                competitions.map((comp) => {
                  return (
                    <tr
                      key={comp.id}
                      className="hover:bg-[#F9FAF9] transition-colors group"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-[#426C5B]">
                        <Link
                          href={`/competitions/${comp.id}`}
                          className="hover:underline flex items-center gap-1.5"
                        >
                          {comp.competition_code}
                        </Link>
                      </td>
                      <td className="py-3 px-4">
                        <Link href={`/competitions/${comp.id}`} className="block group-hover:text-[#426C5B]">
                          <div className="font-semibold text-ink-primary text-xs leading-snug">
                            {comp.name_english}
                          </div>
                          <div className="text-[11px] text-[#426C5B] font-medium leading-snug font-sans">
                            {comp.name_telugu}
                          </div>
                          <div className="text-[10px] text-ink-secondary line-clamp-1 mt-0.5">
                            {comp.description}
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                            comp.event_day === 1
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : comp.event_day === 2
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}
                        >
                          Day {comp.event_day}
                        </span>
                        <div className="text-[10px] text-ink-secondary mt-0.5">
                          {comp.event_date.split(" ")[0]} Dec 2026
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium ${
                            comp.participation_format === "INDIVIDUAL"
                              ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                              : comp.participation_format === "GROUP"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : "bg-purple-50 text-purple-700 border border-purple-200"
                          }`}
                        >
                          {comp.participation_format}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1 max-w-[220px]">
                          {comp.eligible_categories.map((cat) => (
                            <span
                              key={cat}
                              className="px-1.5 py-0.5 text-[9px] rounded bg-soft-green/70 text-[#2D5A46] border border-[#829B91]/30 whitespace-nowrap"
                            >
                              {cat}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {comp.venue_name ? (
                          <div className="flex items-center gap-1 text-[11px] text-[#426C5B] font-medium">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span>{comp.venue_name}</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-ink-secondary italic">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="font-semibold text-ink-primary">
                          {comp.registrations_count || 0}
                        </div>
                        <div className="text-[10px] text-ink-secondary">
                          {comp.students_count || 0} students
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            comp.is_active
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-gray-100 text-gray-600 border border-gray-200"
                          }`}
                        >
                          {comp.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/competitions/${comp.id}`}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-ink-secondary hover:text-[#426C5B]"
                              title="View Dossier"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                          <Link href={`/competitions/${comp.id}/edit`}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-ink-secondary hover:text-[#426C5B]"
                              title="Edit Competition"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-ink-secondary hover:text-ink-primary"
                              >
                                <MoreVertical className="h-3.5 w-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44 text-xs">
                              <DropdownMenuLabel className="text-[10px] text-ink-secondary uppercase tracking-wider">
                                Manage Contest
                              </DropdownMenuLabel>
                              <DropdownMenuItem asChild>
                                <Link
                                  href={`/competitions/${comp.id}`}
                                  className="cursor-pointer"
                                >
                                  <Eye className="h-3.5 w-3.5 mr-2 text-ink-secondary" />
                                  Full Dossier
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link
                                  href={`/competitions/${comp.id}/edit`}
                                  className="cursor-pointer"
                                >
                                  <Edit className="h-3.5 w-3.5 mr-2 text-ink-secondary" />
                                  Edit Details
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleToggleStatus(comp)}
                                className="cursor-pointer"
                              >
                                <RotateCcw className="h-3.5 w-3.5 mr-2 text-ink-secondary" />
                                {comp.is_active ? "Mark Inactive" : "Mark Active"}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination & Summary Footer */}
        <div className="p-4 border-t border-border bg-[#FAFCFB] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-secondary">
          <div>
            Showing <span className="font-semibold text-ink-primary">{competitions.length}</span> of{" "}
            <span className="font-semibold text-ink-primary">{total}</span> total competitions
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isPending}
              onClick={() => {
                const prev = page - 1;
                setPage(prev);
                loadCompetitions(prev, activeTab);
              }}
              className="h-8 px-2.5 text-xs border-border"
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-1" />
              Previous
            </Button>
            <span className="text-xs font-medium text-ink-primary px-2">
              Page {page} of {totalPages || 1}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isPending}
              onClick={() => {
                const next = page + 1;
                setPage(next);
                loadCompetitions(next, activeTab);
              }}
              className="h-8 px-2.5 text-xs border-border"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
