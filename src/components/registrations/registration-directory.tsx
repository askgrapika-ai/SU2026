"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ClipboardList,
  Search,
  Plus,
  Zap,
  Upload,
  BarChart3,
  Filter,
  Download,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  User,
  Users,
  Building2,
  Calendar,
  X,
  RefreshCw,
  FileSpreadsheet,
} from "lucide-react";
import {
  Registration,
  RegistrationType,
  ParticipationType,
  RegistrationStatus,
  Competition,
} from "@/types/registration";
import {
  getRegistrationsAction,
  getCompetitionsAction,
  getRegistrationReportsAction,
  cancelRegistrationAction,
} from "@/lib/registrations/actions";
import { getInstitutionsAction } from "@/lib/institutions/actions";
import { InstitutionWithBranches } from "@/types/institution";
import { RegistrationStats } from "@/types/registration";
import { STUDENT_CATEGORIES } from "@/lib/constants";

interface RegistrationDirectoryProps {
  initialType?: RegistrationType | "ALL";
  initialFormat?: ParticipationType | "ALL";
  initialStatus?: RegistrationStatus | "ALL";
  pageTitle?: string;
  pageSubtitle?: string;
}

export function RegistrationDirectory({
  initialType = "ALL",
  initialFormat = "ALL",
  initialStatus = "ALL",
  pageTitle = "Registration Directory",
  pageSubtitle = "Manage advance Pre-Registrations and event-day Spot Registrations across cultural competitions.",
}: RegistrationDirectoryProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState(searchParams.get("query") || "");
  const [selectedType, setSelectedType] = useState<RegistrationType | "ALL">(
    (searchParams.get("type") as RegistrationType) || initialType
  );
  const [selectedFormat, setSelectedFormat] = useState<ParticipationType | "ALL">(
    (searchParams.get("format") as ParticipationType) || initialFormat
  );
  const [selectedCompetition, setSelectedCompetition] = useState<string>("ALL");
  const [selectedInstitution, setSelectedInstitution] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>(
    searchParams.get("category") || "ALL"
  );
  const [selectedDay, setSelectedDay] = useState<number | "ALL">("ALL");
  const [selectedStatus, setSelectedStatus] = useState<RegistrationStatus | "ALL">(
    (searchParams.get("status") as RegistrationStatus) || initialStatus
  );

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Data state
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [institutions, setInstitutions] = useState<InstitutionWithBranches[]>([]);
  const [regStats, setRegStats] = useState<RegistrationStats | null>(null);

  // Cancel Modal state
  const [cancellingRegistration, setCancellingRegistration] = useState<Registration | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  // Load competitions, institutions, and live category stats once
  useEffect(() => {
    async function loadMeta() {
      const [comps, instRes, statsRes] = await Promise.all([
        getCompetitionsAction(),
        getInstitutionsAction({ limit: 500 }),
        getRegistrationReportsAction(),
      ]);
      setCompetitions(comps);
      setInstitutions(instRes.institutions || []);
      setRegStats(statsRes);
    }
    loadMeta();
  }, []);

  // Fetch registrations with filters
  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await getRegistrationsAction({
        query: searchQuery,
        registrationType: selectedType,
        participationType: selectedFormat,
        competitionId: selectedCompetition,
        institutionId: selectedInstitution,
        categoryId: selectedCategory,
        eventDay: selectedDay,
        status: selectedStatus,
        page: currentPage,
        pageSize,
      });

      setRegistrations(res.data);
      setTotalCount(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      console.error("Error fetching registrations:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 200);
    return () => clearTimeout(timer);
  }, [
    searchQuery,
    selectedType,
    selectedFormat,
    selectedCompetition,
    selectedInstitution,
    selectedCategory,
    selectedDay,
    selectedStatus,
    currentPage,
  ]);

  // Handle Cancel Submission
  const handleConfirmCancel = async () => {
    if (!cancellingRegistration) return;
    if (!cancelReason.trim()) {
      setCancelError("Please enter a valid cancellation reason.");
      return;
    }

    setCancelLoading(true);
    setCancelError(null);
    try {
      const res = await cancelRegistrationAction(cancellingRegistration.id, cancelReason);
      if (res.success) {
        setCancellingRegistration(null);
        setCancelReason("");
        fetchData();
      } else {
        setCancelError(res.error || "Failed to cancel registration.");
      }
    } catch (e: any) {
      setCancelError(e.message || "An error occurred.");
    } finally {
      setCancelLoading(false);
    }
  };

  // CSV Export
  const handleExportCSV = () => {
    if (registrations.length === 0) return;

    const headers = [
      "Registration Code",
      "Registration Type",
      "Participation Type",
      "Student / Team Name",
      "Student ID(s)",
      "Institution Name",
      "Branch",
      "Competition Code",
      "Competition Name",
      "Category",
      "Event Day",
      "Registration Status",
      "Registered At",
      "Cancellation Reason",
    ];

    const rows = registrations.map((r) => {
      const studentNames = r.students.map((s) => s.student_name).join("; ");
      const studentIds = r.students.map((s) => s.student_code).join("; ");
      const participantLabel = r.team ? `${r.team.team_name} (${studentNames})` : studentNames;

      return [
        `"${r.registration_code}"`,
        `"${r.registration_type}"`,
        `"${r.participation_type}"`,
        `"${participantLabel.replace(/"/g, '""')}"`,
        `"${studentIds}"`,
        `"${r.institution_name.replace(/"/g, '""')}"`,
        `"${(r.branch_name || "").replace(/"/g, '""')}"`,
        `"${r.competition_code}"`,
        `"${r.competition_name_english.replace(/"/g, '""')}"`,
        `"${r.category_name}"`,
        `"Day ${r.event_day}"`,
        `"${r.registration_status}"`,
        `"${new Date(r.registered_at).toLocaleString()}"`,
        `"${(r.cancellation_reason || "").replace(/"/g, '""')}"`,
      ].join(",");
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `registrations_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#829B91]/15 text-[#829B91] flex items-center justify-center font-bold">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{pageTitle}</h1>
              <p className="text-sm text-slate-500">{pageSubtitle}</p>
            </div>
          </div>
        </div>

        {/* Global Action Shortcuts */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/registrations/spot"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-all"
          >
            <Zap className="h-4 w-4" />
            Spot Desk
          </Link>
          <Link
            href="/registrations/individual"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg bg-[#829B91] hover:bg-[#6f857c] text-white shadow-sm transition-all"
          >
            <User className="h-4 w-4" />
            + Individual
          </Link>
          <Link
            href="/registrations/group"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-sm transition-all"
          >
            <Users className="h-4 w-4" />
            + Team
          </Link>
          <Link
            href="/registrations/import"
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-sm"
          >
            <Upload className="h-4 w-4 text-slate-500" />
            Excel Import
          </Link>
          <Link
            href="/registrations/reports"
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-sm"
          >
            <BarChart3 className="h-4 w-4 text-slate-500" />
            Reports
          </Link>
        </div>
      </div>

      {/* Tabs navigation for quick mode filtering */}
      <div className="flex flex-wrap gap-2 border-b pb-2">
        <button
          onClick={() => {
            setSelectedType("ALL");
            setSelectedFormat("ALL");
            setSelectedStatus("ALL");
            setCurrentPage(1);
          }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            selectedType === "ALL" && selectedFormat === "ALL" && selectedStatus === "ALL"
              ? "bg-[#829B91] text-white shadow-xs"
              : "bg-slate-100 hover:bg-slate-200 text-slate-700"
          }`}
        >
          All Registrations
        </button>
        <button
          onClick={() => {
            setSelectedType("PRE_REGISTRATION");
            setSelectedFormat("ALL");
            setSelectedStatus("ALL");
            setCurrentPage(1);
          }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            selectedType === "PRE_REGISTRATION"
              ? "bg-[#829B91] text-white shadow-xs"
              : "bg-slate-100 hover:bg-slate-200 text-slate-700"
          }`}
        >
          Pre-Registrations
        </button>
        <button
          onClick={() => {
            setSelectedType("SPOT_REGISTRATION");
            setSelectedFormat("ALL");
            setSelectedStatus("ALL");
            setCurrentPage(1);
          }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            selectedType === "SPOT_REGISTRATION"
              ? "bg-amber-600 text-white shadow-xs"
              : "bg-slate-100 hover:bg-slate-200 text-slate-700"
          }`}
        >
          Spot Registrations
        </button>
        <button
          onClick={() => {
            setSelectedFormat("INDIVIDUAL");
            setSelectedStatus("ALL");
            setCurrentPage(1);
          }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            selectedFormat === "INDIVIDUAL" && selectedType === "ALL"
              ? "bg-[#829B91] text-white shadow-xs"
              : "bg-slate-100 hover:bg-slate-200 text-slate-700"
          }`}
        >
          Individual Only
        </button>
        <button
          onClick={() => {
            setSelectedFormat("GROUP");
            setSelectedStatus("ALL");
            setCurrentPage(1);
          }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            selectedFormat === "GROUP" && selectedType === "ALL"
              ? "bg-[#829B91] text-white shadow-xs"
              : "bg-slate-100 hover:bg-slate-200 text-slate-700"
          }`}
        >
          Group / Teams
        </button>
        <button
          onClick={() => {
            setSelectedStatus("CANCELLED");
            setCurrentPage(1);
          }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
            selectedStatus === "CANCELLED"
              ? "bg-rose-600 text-white shadow-xs"
              : "bg-slate-100 hover:bg-slate-200 text-slate-700"
          }`}
        >
          Cancelled
        </button>
      </div>

      {/* Live Category Breakdown Bar (Exact Counts & Quick Click Filter) */}
      {regStats && (
        <div className="flex flex-wrap items-center gap-2 bg-[#F8FAF9] border border-slate-200 rounded-xl px-3.5 py-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
            Category Counts:
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("ALL");
              setCurrentPage(1);
            }}
            className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
              selectedCategory === "ALL"
                ? "bg-[#426C5B] text-white border-[#426C5B]"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            All ({regStats.confirmedRegistrations})
          </button>
          {regStats.byCategory.map((cat) => (
            <button
              key={cat.categoryName}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.categoryName);
                setCurrentPage(1);
              }}
              className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                selectedCategory === cat.categoryName
                  ? "bg-[#426C5B] text-white border-[#426C5B]"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {cat.categoryName}: {cat.count}
            </button>
          ))}
        </div>
      )}

      {/* Search & Multi-Filters Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Registration ID (REG-2026-XXXXX), Student ID, Student Name, Team, Institution, Phone..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#829B91]/40 focus:border-[#829B91] transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Quick Clear & Export Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedType("ALL");
                setSelectedFormat("ALL");
                setSelectedCompetition("ALL");
                setSelectedInstitution("ALL");
                setSelectedCategory("ALL");
                setSelectedDay("ALL");
                setSelectedStatus("ALL");
                setCurrentPage(1);
              }}
              className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition-all"
            >
              Reset Filters
            </button>
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#829B91] hover:text-[#6a8077] border border-[#829B91]/30 hover:border-[#829B91] rounded-lg hover:bg-[#829B91]/10 transition-all"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Granular Filter Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5 pt-1 border-t border-slate-100">
          {/* Competition Filter */}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Competition
            </label>
            <select
              value={selectedCompetition}
              onChange={(e) => {
                setSelectedCompetition(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full text-xs py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-md text-slate-700 focus:outline-hidden focus:border-[#829B91]"
            >
              <option value="ALL">All Competitions (14)</option>
              {competitions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.competition_code}: {c.name_english}
                </option>
              ))}
            </select>
          </div>

          {/* Institution Filter */}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Institution
            </label>
            <select
              value={selectedInstitution}
              onChange={(e) => {
                setSelectedInstitution(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full text-xs py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-md text-slate-700 focus:outline-hidden focus:border-[#829B91]"
            >
              <option value="ALL">All Institutions ({institutions.length})</option>
              {institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.institution_name}
                </option>
              ))}
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full text-xs py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-md text-slate-700 focus:outline-hidden focus:border-[#829B91]"
            >
              <option value="ALL">All Categories (5)</option>
              {STUDENT_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name} ({cat.classes})
                </option>
              ))}
            </select>
          </div>

          {/* Event Day Filter */}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Event Day
            </label>
            <select
              value={selectedDay}
              onChange={(e) => {
                setSelectedDay(e.target.value === "ALL" ? "ALL" : Number(e.target.value));
                setCurrentPage(1);
              }}
              className="w-full text-xs py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-md text-slate-700 focus:outline-hidden focus:border-[#829B91]"
            >
              <option value="ALL">All Days (17-19 Dec)</option>
              <option value="1">Day 1 (17 Dec)</option>
              <option value="2">Day 2 (18 Dec)</option>
              <option value="3">Day 3 (19 Dec)</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value as any);
                setCurrentPage(1);
              }}
              className="w-full text-xs py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-md text-slate-700 focus:outline-hidden focus:border-[#829B91]"
            >
              <option value="ALL">All Statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Registrations Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-[#829B91]" />
            Loading registrations database...
          </div>
        ) : registrations.length === 0 ? (
          <div className="p-12 text-center">
            <div className="h-12 w-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <ClipboardList className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-800">No registrations found</h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
              No registration entries match your current search and filter criteria.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <Link
                href="/registrations/individual"
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#829B91] text-white"
              >
                + Individual Registration
              </Link>
              <Link
                href="/registrations/spot"
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 text-white"
              >
                Open Spot Desk
              </Link>
            </div>
          </div>
        ) : (
          <div>
            {/* Mobile / Tablet Responsive Cards (Zero Horizontal Scroll) */}
            <div className="lg:hidden divide-y divide-slate-100">
              {registrations.map((reg) => {
                const isTeam = reg.participation_type === "GROUP";
                const primaryStudent = reg.students[0];
                return (
                  <div key={reg.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {reg.token_number && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-black bg-orange-100 text-orange-950 border border-orange-300">
                            {reg.token_number}
                          </span>
                        )}
                        <Link
                          href={`/registrations/${reg.id}`}
                          className="font-mono text-xs font-bold text-orange-800 hover:underline"
                        >
                          {reg.registration_code}
                        </Link>
                      </div>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                          reg.registration_type === "SPOT_REGISTRATION"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-teal-100 text-teal-800"
                        }`}
                      >
                        {reg.registration_type === "SPOT_REGISTRATION" ? "Spot" : "Pre-Reg"}
                      </span>
                    </div>

                    <div>
                      {isTeam && reg.team ? (
                        <div className="font-semibold text-slate-900 text-sm">
                          {reg.team.team_name} ({reg.team.member_count} Members)
                        </div>
                      ) : (
                        <div className="font-semibold text-slate-900 text-sm">
                          {primaryStudent?.student_name || "—"}
                        </div>
                      )}
                      <div className="text-xs text-slate-500">
                        {reg.institution_name} · {reg.category_name}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 text-xs">
                      <span className="font-medium text-slate-700 truncate">
                        {reg.competition_name_english} (Day {reg.event_day})
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Link
                          href={`/registrations/${reg.id}`}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs"
                        >
                          Details
                        </Link>
                        {reg.registration_status === "CONFIRMED" && (
                          <button
                            onClick={() => {
                              setCancellingRegistration(reg);
                              setCancelReason("Marked absent at event day reporting desk");
                              setCancelError(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 font-bold text-xs border border-red-200"
                          >
                            Absent
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Fixed Table (Zero Horizontal Scroll) */}
            <div className="hidden lg:block w-full">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="bg-slate-100 text-[11px] font-extrabold text-slate-800 uppercase tracking-wider border-b border-slate-300">
                  <tr>
                    <th className="py-3 px-3 w-[14%]">Token &amp; ID</th>
                    <th className="py-3 px-3 w-[25%]">Participant &amp; School</th>
                    <th className="py-3 px-3 w-[24%]">Competition &amp; Day</th>
                    <th className="py-3 px-3 w-[17%]">Type &amp; Status</th>
                    <th className="py-3 px-3 w-[20%] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registrations.map((reg) => {
                    const isTeam = reg.participation_type === "GROUP";
                    const primaryStudent = reg.students[0];

                    return (
                      <tr
                        key={reg.id}
                        className="hover:bg-slate-50/80 transition-colors group"
                      >
                        <td className="py-3 px-3 break-words">
                          {reg.token_number ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-black bg-orange-100 text-orange-950 border border-orange-300">
                              {reg.token_number}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono text-xs">—</span>
                          )}
                          <Link
                            href={`/registrations/${reg.id}`}
                            className="font-mono text-[11px] font-bold text-orange-800 hover:underline block mt-0.5"
                          >
                            {reg.registration_code}
                          </Link>
                        </td>

                        <td className="py-3 px-3 break-words">
                          {isTeam && reg.team ? (
                            <div>
                              <div className="font-semibold text-slate-800">
                                {reg.team.team_name} ({reg.team.member_count})
                              </div>
                              <p className="text-xs text-slate-500">
                                {reg.institution_name}
                              </p>
                            </div>
                          ) : primaryStudent ? (
                            <div>
                              <Link
                                href={`/students/${primaryStudent.student_id}`}
                                className="font-semibold text-slate-800 hover:text-[#829B91] hover:underline block"
                              >
                                {primaryStudent.student_name}
                              </Link>
                              <p className="text-xs text-slate-500 truncate">
                                {reg.institution_name}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {primaryStudent.class_name} · {reg.category_name}
                              </p>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        <td className="py-3 px-3 break-words">
                          <span className="font-medium text-slate-800 block">
                            {reg.competition_name_english}
                          </span>
                          <span className="text-xs text-slate-500 block">
                            {reg.competition_name_telugu} · Day {reg.event_day}
                          </span>
                        </td>

                        <td className="py-3 px-3 break-words">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                                reg.registration_type === "SPOT_REGISTRATION"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-teal-100 text-teal-800"
                              }`}
                            >
                              {reg.registration_type === "SPOT_REGISTRATION" ? "Spot" : "Pre-Reg"}
                            </span>
                            {reg.registration_status === "CONFIRMED" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="h-3 w-3" />
                                Confirmed
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                <XCircle className="h-3 w-3" />
                                Cancelled
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <Link
                              href={`/registrations/${reg.id}`}
                              className="p-1 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1 transition-colors"
                              title="View Registration Details"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Details</span>
                            </Link>

                            {reg.registration_status === "CONFIRMED" && (
                              <button
                                onClick={() => {
                                  setCancellingRegistration(reg);
                                  setCancelReason("Marked absent at event day reporting desk");
                                  setCancelError(null);
                                }}
                                className="p-1 px-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs border border-red-200 transition-colors cursor-pointer"
                                title="Mark Student Absent"
                              >
                                Mark Absent
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Table Footer with Pagination */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Showing{" "}
            <span className="font-semibold text-slate-700">
              {totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{" "}
            to{" "}
            <span className="font-semibold text-slate-700">
              {Math.min(currentPage * pageSize, totalCount)}
            </span>{" "}
            of <span className="font-semibold text-slate-700">{totalCount}</span> total entries
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage <= 1}
              className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700"
            >
              Previous
            </button>
            <span className="px-2 py-1 text-slate-600 font-medium">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage >= totalPages}
              className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Cancellation Modal Dialog */}
      {cancellingRegistration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5 text-rose-600">
                <AlertTriangle className="h-6 w-6" />
                <h3 className="text-lg font-bold text-slate-900">Cancel Registration</h3>
              </div>
              <button
                onClick={() => setCancellingRegistration(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600">
              Are you sure you want to cancel registration{" "}
              <strong className="text-slate-900 font-mono">
                {cancellingRegistration.registration_code}
              </strong>{" "}
              for{" "}
              <strong className="text-slate-900">
                {cancellingRegistration.competition_name_english}
              </strong>
              ?
            </p>

            <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-800">
              Historical record will be preserved with your cancellation reason for administrative audit.
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Cancellation Reason (Required):
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Student ill, parent requested withdrawal, administrative schedule conflict..."
                rows={3}
                className="w-full p-2.5 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            {cancelError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-xs text-rose-700 rounded-lg">
                {cancelError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t">
              <button
                type="button"
                onClick={() => setCancellingRegistration(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Go Back
              </button>
              <button
                type="button"
                disabled={cancelLoading}
                onClick={handleConfirmCancel}
                className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg transition-colors"
              >
                {cancelLoading ? "Cancelling..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
