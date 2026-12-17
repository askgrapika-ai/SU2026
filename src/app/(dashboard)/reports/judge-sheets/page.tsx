"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Printer,
  Trophy,
  Calendar,
  MapPin,
  Clock,
  RefreshCw,
  Users,
  CheckCircle2,
  ArrowLeft,
  FileText,
  Zap,
} from "lucide-react";
import { Competition, Registration } from "@/types/registration";
import {
  getCompetitionsAction,
  getJudgeCallingSheetAction,
  JudgeCallingSheetGroup,
} from "@/lib/registrations/actions";

function getTodayIstClient(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatReadableIstDate(dateStr: string): string {
  if (!dateStr || dateStr === "ALL") return "All Spot Dates";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatIstEntryTime(isoStr?: string | null): string {
  if (!isoStr) return "—";
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function CallingRosterTable({
  registrations,
  showRegTime,
}: {
  registrations: Registration[];
  showRegTime: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse border border-slate-400 text-xs">
        <thead>
          <tr className="bg-slate-100 text-slate-900 font-extrabold">
            <th className="border border-slate-400 px-2 py-2 text-center w-12">Call #</th>
            <th className="border border-slate-400 px-3 py-2 text-center w-20">Token #</th>
            <th className="border border-slate-400 px-3 py-2 text-left">Participant / Troupe Name</th>
            <th className="border border-slate-400 px-3 py-2 text-center w-28">Class</th>
            <th className="border border-slate-400 px-3 py-2 text-left">School / College</th>
            {showRegTime && (
              <th className="border border-slate-400 px-2 py-2 text-center w-24">Entry Time</th>
            )}
            <th className="border border-slate-400 px-3 py-2 text-center w-28">Roll Call</th>
            <th className="border border-slate-400 px-3 py-2 text-center w-36">Score &amp; Remarks</th>
          </tr>
        </thead>
        <tbody>
          {registrations.map((reg, idx) => {
            const student = reg.students && reg.students[0];
            const displayName = reg.team
              ? `${reg.team.team_name} (Lead: ${reg.team.team_leader_name || "—"})`
              : student?.student_name || "—";
            const displayClass = student?.class_name || reg.category_name;
            const displaySchool = reg.institution_name;
            const token = reg.token_number || `#${String(idx + 1).padStart(2, "0")}`;

            return (
              <tr key={reg.id} className="hover:bg-slate-50/50">
                <td className="border border-slate-400 px-2 py-2.5 text-center font-bold text-slate-600">
                  {idx + 1}
                </td>
                <td className="border border-slate-400 px-3 py-2.5 text-center font-black text-sm text-slate-900 bg-slate-50">
                  {token}
                </td>
                <td className="border border-slate-400 px-3 py-2.5 font-bold text-slate-900">
                  {displayName}
                </td>
                <td className="border border-slate-400 px-3 py-2.5 text-center font-semibold text-slate-700">
                  {displayClass}
                </td>
                <td className="border border-slate-400 px-3 py-2.5 font-semibold text-slate-700">
                  {displaySchool}
                </td>
                {showRegTime && (
                  <td className="border border-slate-400 px-2 py-2.5 text-center font-mono text-[11px] font-semibold text-amber-800">
                    {formatIstEntryTime(reg.registered_at)}
                  </td>
                )}
                <td className="border border-slate-400 px-2 py-2.5 text-center font-semibold text-slate-800">
                  <span className="inline-flex items-center gap-2">
                    <span>[ &nbsp; ] P</span>
                    <span>[ &nbsp; ] A</span>
                  </span>
                </td>
                <td className="border border-slate-400 px-2 py-2.5 text-center">
                  <div className="h-6 border-b border-dashed border-slate-300"></div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function JudgeCallingSheetsPage() {
  const todayIst = getTodayIstClient();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [selectedCompId, setSelectedCompId] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [sortMode, setSortMode] = useState<"SCHOOL_ROTATED" | "TOKEN">("SCHOOL_ROTATED");
  const [sheetType, setSheetType] = useState<"ALL" | "PRE_REGISTRATION" | "SPOT_REGISTRATION">("ALL");
  const [spotDate, setSpotDate] = useState<string>(todayIst);
  const [eventDayFilter, setEventDayFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [loadingSheet, setLoadingSheet] = useState(false);

  // Calling Sheet Data
  const [sheetData, setSheetData] = useState<{
    competition?: Competition;
    registrations: Registration[];
    groups?: JudgeCallingSheetGroup[];
    venueName: string;
    scheduledTime: string;
    totalParticipants: number;
    categoryCounts?: Record<string, number>;
    todayIstDate?: string;
    resolvedDateIst?: string;
  } | null>(null);

  // 1. Load Competitions list
  useEffect(() => {
    async function loadComps() {
      setLoading(true);
      try {
        const comps = await getCompetitionsAction();
        setCompetitions(comps);
        if (comps.length > 0) {
          setSelectedCompId(comps[0].id);
        }
      } catch (err) {
        console.error("Error loading competitions", err);
      } finally {
        setLoading(false);
      }
    }
    loadComps();
  }, []);

  // 2. Load Calling Sheet for selected filters
  const loadCallingSheet = async (
    compId: string,
    categoryName: string = selectedCategory,
    orderMode: "SCHOOL_ROTATED" | "TOKEN" = sortMode,
    regMode: "ALL" | "PRE_REGISTRATION" | "SPOT_REGISTRATION" = sheetType,
    dateFilter: string = spotDate,
    dayFilter: string = eventDayFilter
  ) => {
    if (!compId) return;
    setLoadingSheet(true);
    try {
      const res = await getJudgeCallingSheetAction(compId, {
        categoryName,
        sortMode: orderMode,
        registrationType: regMode,
        registeredDate: regMode === "SPOT_REGISTRATION" ? dateFilter : "ALL",
        eventDay: dayFilter !== "ALL" ? Number(dayFilter) : undefined,
      });
      if (res.success) {
        setSheetData(res);
      }
    } catch (err) {
      console.error("Error loading sheet data", err);
    } finally {
      setLoadingSheet(false);
    }
  };

  useEffect(() => {
    if (selectedCompId) {
      loadCallingSheet(
        selectedCompId,
        selectedCategory,
        sortMode,
        sheetType,
        spotDate,
        eventDayFilter
      );
    }
  }, [selectedCompId, selectedCategory, sortMode, sheetType, spotDate, eventDayFilter]);

  const handleSheetTypeChange = (nextType: "ALL" | "PRE_REGISTRATION" | "SPOT_REGISTRATION") => {
    setSheetType(nextType);
    if (nextType === "SPOT_REGISTRATION") {
      setSpotDate(todayIst);
      setSelectedCompId("ALL_COMPETITIONS");
      setSelectedCategory("ALL");
    } else if (selectedCompId === "ALL_COMPETITIONS" && competitions.length > 0) {
      setSelectedCompId(competitions[0].id);
      setEventDayFilter("ALL");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <RefreshCw className="h-8 w-8 text-orange-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-700">Loading Judge Calling Sheets Desk...</p>
      </div>
    );
  }

  const activeComp = sheetData?.competition;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Non-Printable Header & Controls */}
      <div className="no-print bg-white p-5 rounded-2xl border-2 border-slate-300 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-900 mb-1.5">
              <FileText className="h-3.5 w-3.5 text-orange-700" />
              Official Judge Calling & Evaluation Sheet Desk
            </div>
            <h1 className="text-2xl font-black text-slate-900">
              Print Judge Calling Sheets (A4)
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Select any competition to preview and print clean stage rosters for judges and calling desks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadCallingSheet(selectedCompId)}
              disabled={loadingSheet}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingSheet ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={loadingSheet || !sheetData || sheetData.registrations.length === 0}
              className="px-5 py-2.5 bg-orange-700 hover:bg-orange-800 text-white rounded-xl font-extrabold text-sm shadow-md transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>🖨️ Print A4 Judge Sheet</span>
            </button>
          </div>
        </div>

        {/* Sheet Type Mode Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => handleSheetTypeChange("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                sheetType === "ALL"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All Entries (Pre + Spot)
            </button>
            <button
              type="button"
              onClick={() => handleSheetTypeChange("PRE_REGISTRATION")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                sheetType === "PRE_REGISTRATION"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Pre-Reg Only
            </button>
            <button
              type="button"
              onClick={() => handleSheetTypeChange("SPOT_REGISTRATION")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer ${
                sheetType === "SPOT_REGISTRATION"
                  ? "bg-amber-600 text-white shadow-sm"
                  : "text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200"
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Spot Reg Only (Today&apos;s Add-On Print)</span>
            </button>
          </div>
        </div>

        {/* Spot Registration Date Bar (separates today's spot entries from earlier days) */}
        {sheetType === "SPOT_REGISTRATION" && (
          <div className="bg-amber-50/90 border border-amber-300 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-amber-700" />
                Spot Entry Date (IST):
              </span>
              {[
                { label: `Today (${formatReadableIstDate(todayIst)})`, value: todayIst },
                { label: "Day 1 (17 Dec)", value: "2026-12-17" },
                { label: "Day 2 (18 Dec)", value: "2026-12-18" },
                { label: "Day 3 (19 Dec)", value: "2026-12-19" },
                { label: "All Spot Dates", value: "ALL" },
              ]
                .filter((opt, idx, arr) => arr.findIndex((o) => o.value === opt.value) === idx)
                .map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSpotDate(opt.value)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      spotDate === opt.value
                        ? "bg-amber-700 text-white shadow-xs"
                        : "bg-white text-amber-900 border border-amber-300 hover:bg-amber-100"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                value={spotDate === "ALL" ? "" : spotDate}
                onChange={(e) => setSpotDate(e.target.value || "ALL")}
                className="px-2.5 py-1 bg-white border border-amber-300 rounded-lg text-xs font-bold text-slate-900"
                title="Custom Spot Entry Date"
              />
              <select
                value={eventDayFilter}
                onChange={(e) => setEventDayFilter(e.target.value)}
                className="px-2.5 py-1 bg-white border border-amber-300 rounded-lg text-xs font-bold text-slate-900"
                title="Filter Competition Day"
              >
                <option value="ALL">All Competition Days</option>
                <option value="1">Day 1 Contests (17 Dec)</option>
                <option value="2">Day 2 Contests (18 Dec)</option>
                <option value="3">Day 3 Contests (19 Dec)</option>
              </select>
            </div>
          </div>
        )}

        {/* Competition, Category & Order Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">
              Select Competition
            </label>
            <select
              value={selectedCompId}
              onChange={(e) => {
                setSelectedCompId(e.target.value);
                setSelectedCategory("ALL");
              }}
              className="w-full px-3 py-2.5 bg-white border-2 border-slate-400 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-orange-600"
            >
              <option value="ALL_COMPETITIONS">
                All Competitions Combined (Only Contests With Matching Entries)
              </option>
              {competitions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name_telugu} ({c.name_english}) — Day {c.event_day} [{c.participation_format}]
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">
              Category Filter
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border-2 border-slate-400 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-orange-600"
            >
              <option value="ALL">All Categories</option>
              {["Sub Juniors", "Juniors - 1", "Juniors - 2", "Seniors", "Super Seniors"].map((cat) => (
                <option key={cat} value={cat}>
                  {cat} ({sheetData?.categoryCounts?.[cat] ?? 0})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-1">
              Calling Sequence
            </label>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as "SCHOOL_ROTATED" | "TOKEN")}
              className="w-full px-3 py-2.5 bg-white border-2 border-slate-400 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-orange-600"
            >
              <option value="SCHOOL_ROTATED">School-Rotated (2 / School)</option>
              <option value="TOKEN">Token # Sequence</option>
            </select>
          </div>
        </div>

        <div className="bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200 text-xs flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-semibold">Total Enrolled:</span>
            <strong className="text-sm font-black text-slate-900">
              {sheetData?.totalParticipants || 0} Contestants
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-semibold">Venue &amp; Time:</span>
            <strong className="text-xs font-bold text-orange-900">
              {sheetData?.venueName || "AGK Premises"} • {sheetData?.scheduledTime || "9:00 AM"}
            </strong>
          </div>
        </div>
      </div>

      {/* Printable A4 Container */}
      <div className="print-container bg-white p-8 rounded-2xl border-2 border-slate-300 shadow-md">
        {/* Printable Header */}
        <div className="border-b-2 border-slate-800 pb-4 mb-4 text-center space-y-1">
          <h2 className="text-xl font-black uppercase tracking-wider text-slate-900">
            BHARATIYA SAMSKRUTI UTSAV — 2026
          </h2>
          <p className="text-xs font-bold text-slate-700">
            భారతీయ సంస్కృతి ఉత్సవ్ - 2026 • Akondi Simhachalam Services Trust
          </p>
          <div className="text-[11px] font-semibold text-slate-600">
            Website: akonditrust.com • Contact: 98854 50524 • Dates: 17–19 December 2026
          </div>
          <div
            className={`inline-block mt-2 px-4 py-1 text-white rounded-md text-xs font-extrabold uppercase tracking-widest ${
              sheetType === "SPOT_REGISTRATION" ? "bg-amber-700" : "bg-slate-900"
            }`}
          >
            {sheetType === "SPOT_REGISTRATION"
              ? `SPOT REGISTRATION ADD-ON CALLING SHEET — ${
                  spotDate === "ALL" ? "ALL SPOT DATES" : formatReadableIstDate(spotDate).toUpperCase()
                }`
              : sheetType === "PRE_REGISTRATION"
              ? "PRE-REGISTRATION STAGE CALLING & JUDGE EVALUATION SHEET"
              : "OFFICIAL STAGE CALLING & JUDGE EVALUATION SHEET"}
          </div>
          <p className="text-[11px] font-semibold text-slate-700 pt-1">
            Mode:{" "}
            {sheetType === "SPOT_REGISTRATION"
              ? `Spot Reg Only (${formatReadableIstDate(spotDate)})`
              : sheetType === "PRE_REGISTRATION"
              ? "Pre-Reg Only"
              : "All Entries"}{" "}
            • Category: {selectedCategory === "ALL" ? "All Categories" : selectedCategory} • Sequence:{" "}
            {sortMode === "SCHOOL_ROTATED" ? "School-Rotated (2 per School / Round)" : "Token # Sequence"} • Total:{" "}
            {sheetData?.totalParticipants || 0}
          </p>
        </div>

        {selectedCompId === "ALL_COMPETITIONS" ? (
          sheetData?.groups && sheetData.groups.length > 0 ? (
            <div className="space-y-8">
              {sheetData.groups.map((grp, grpIdx) => (
                <div
                  key={grp.competition.id}
                  className={grpIdx > 0 ? "pt-6 border-t-2 border-slate-300 break-inside-avoid" : ""}
                >
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs mb-3">
                    <div>
                      <span className="text-slate-500 font-semibold block">Competition:</span>
                      <strong className="text-slate-900 font-extrabold text-sm block">
                        {grp.competition.name_telugu} ({grp.competition.name_english})
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-semibold block">Event Day &amp; Entries:</span>
                      <strong className="text-slate-900 font-bold block">
                        Day {grp.competition.event_day} • {grp.totalParticipants}{" "}
                        {grp.totalParticipants === 1 ? "Entry" : "Entries"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-semibold block">Venue / Stage:</span>
                      <strong className="text-slate-900 font-bold block">{grp.venueName}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-semibold block">Scheduled Time:</span>
                      <strong className="text-slate-900 font-bold block">{grp.scheduledTime}</strong>
                    </div>
                  </div>
                  <CallingRosterTable
                    registrations={grp.registrations}
                    showRegTime={sheetType === "SPOT_REGISTRATION"}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-xl space-y-2">
              <Trophy className="h-10 w-10 text-slate-400 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">
                {sheetType === "SPOT_REGISTRATION"
                  ? `No Spot Registrations Found for ${formatReadableIstDate(spotDate)}`
                  : "No Matching Registrations Found"}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {sheetType === "SPOT_REGISTRATION"
                  ? "Spot entries recorded on the selected IST date will appear here separated by competition, ready to print without reprinting previous days or pre-registrations."
                  : "Adjust the filters above or enroll participants at the Spot Registration Desk."}
              </p>
              <div className="pt-2 no-print">
                <Link
                  href="/registrations/spot"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-700 text-white rounded-lg text-xs font-bold hover:bg-orange-800 transition-colors"
                >
                  <span>Go to Spot Registration Desk</span>
                </Link>
              </div>
            </div>
          )
        ) : (
          <>
            {/* Single Competition Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs mb-5">
              <div>
                <span className="text-slate-500 font-semibold block">Competition:</span>
                <strong className="text-slate-900 font-extrabold text-sm block">
                  {activeComp ? `${activeComp.name_telugu} (${activeComp.name_english})` : "—"}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Event Day &amp; Date:</span>
                <strong className="text-slate-900 font-bold block">
                  Day {activeComp?.event_day || 1} •{" "}
                  {activeComp?.event_day === 1
                    ? "17 Dec 2026"
                    : activeComp?.event_day === 2
                    ? "18 Dec 2026"
                    : "19 Dec 2026"}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Venue / Stage:</span>
                <strong className="text-slate-900 font-bold block">
                  {sheetData?.venueName || "AGK Premises"}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Scheduled Time:</span>
                <strong className="text-slate-900 font-bold block">
                  {sheetData?.scheduledTime || "9:00 AM"}
                </strong>
              </div>
            </div>

            {/* Judge Signature & Name Line */}
            <div className="grid grid-cols-2 gap-4 pb-4 mb-4 border-b border-slate-200 text-xs">
              <div>
                <span className="font-bold text-slate-700">Judge / Evaluator Name:</span>
                <div className="mt-1 border-b border-dashed border-slate-400 h-5"></div>
              </div>
              <div>
                <span className="font-bold text-slate-700">Judge Signature:</span>
                <div className="mt-1 border-b border-dashed border-slate-400 h-5"></div>
              </div>
            </div>

            {/* Table of Enrolled Contestants */}
            {sheetData && sheetData.registrations.length > 0 ? (
              <CallingRosterTable
                registrations={sheetData.registrations}
                showRegTime={sheetType === "SPOT_REGISTRATION"}
              />
            ) : (
              <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-xl space-y-2">
                <Trophy className="h-10 w-10 text-slate-400 mx-auto" />
                <h3 className="text-sm font-bold text-slate-800">
                  {sheetType === "SPOT_REGISTRATION"
                    ? `No Spot Registrations Found for ${
                        activeComp?.name_english || "this competition"
                      } on ${formatReadableIstDate(spotDate)}`
                    : `No Participants Enrolled Yet for ${activeComp?.name_english || "this competition"}`}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {sheetType === "SPOT_REGISTRATION"
                    ? "Only spot entries registered on the selected date appear here so previous days' spot registrations and pre-registrations are never repeated."
                    : "Contestants registered at the Spot Registration Desk will appear here in sequential token order."}
                </p>
                <div className="pt-2 no-print">
                  <Link
                    href="/registrations/spot"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-700 text-white rounded-lg text-xs font-bold hover:bg-orange-800 transition-colors"
                  >
                    <span>Go to Spot Registration Desk</span>
                  </Link>
                </div>
              </div>
            )}
          </>
        )}

        {/* Printable Footer */}
        <div className="mt-6 pt-4 border-t border-slate-300 flex justify-between items-center text-[10px] text-slate-500">
          <span>Official Document — Akondi Simhachalam Services Trust (BSU-2026)</span>
          <span>Printed from Bharatiya Samskruti Utsav Management System</span>
          <span>Page 1 of 1</span>
        </div>
      </div>
    </div>
  );
}
