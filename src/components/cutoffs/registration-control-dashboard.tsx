"use client";

import React, { useState, useEffect, useMemo, useTransition } from "react";
import Link from "next/link";
import {
  RegistrationCutoff,
  RegistrationCutoffHistory,
  CutoffSummaryStats,
  RegistrationCutoffStatus,
  ExtendCutoffInput,
  ReopenCutoffInput,
  ManualCloseInput,
} from "@/types/cutoff";
import { CountdownTimer } from "@/components/cutoffs/countdown-timer";
import {
  getRegistrationCutoffsAction,
  getCutoffSummaryStatsAction,
  getCutoffHistoryAction,
  extendCutoffAction,
  reopenCutoffAction,
  manualCloseCutoffAction,
  resetCutoffToAutomaticAction,
  toggleUnscheduledRegistrationAction,
  getServerTimeAction,
  setSimulatedReferenceTimeAction,
} from "@/lib/cutoffs/actions";
import { toast } from "@/lib/toast";
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  Filter,
  Download,
  History,
  Lock,
  Unlock,
  Calendar,
  MapPin,
  Flame,
  ArrowRight,
  SlidersHorizontal,
  Info,
  Timer,
  ShieldAlert,
} from "lucide-react";

export function RegistrationControlDashboard() {
  const [cutoffs, setCutoffs] = useState<RegistrationCutoff[]>([]);
  const [stats, setStats] = useState<CutoffSummaryStats | null>(null);
  const [historyList, setHistoryList] = useState<RegistrationCutoffHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedFormat, setSelectedFormat] = useState<string>("ALL");

  // Server Time & Simulation state
  const [serverTimeInfo, setServerTimeInfo] = useState<{
    iso: string;
    epoch: number;
    ist_formatted: string;
    simulated: boolean;
  } | null>(null);

  // Modal dialog states
  const [activeModal, setActiveModal] = useState<
    "NONE" | "EXTEND" | "REOPEN" | "MANUAL_CLOSE" | "HISTORY"
  >("NONE");
  const [selectedRecord, setSelectedRecord] = useState<RegistrationCutoff | null>(null);

  // Form input states
  const [newCutoffTime, setNewCutoffTime] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Load initial data
  const loadData = async () => {
    try {
      const [cutoffsData, statsData, timeData] = await Promise.all([
        getRegistrationCutoffsAction(),
        getCutoffSummaryStatsAction(),
        getServerTimeAction(),
      ]);
      setCutoffs(cutoffsData);
      setStats(statsData);
      setServerTimeInfo(timeData);
    } catch (err) {
      console.error("Failed to load cutoffs data:", err);
      toast.error("Failed to load cutoffs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // Refresh stats periodically
    const timer = setInterval(() => {
      getCutoffSummaryStatsAction().then(setStats);
      getServerTimeAction().then(setServerTimeInfo);
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // Filtered cutoffs list
  const filteredCutoffs = useMemo(() => {
    return cutoffs.filter((c) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName =
          c.competition_name_english.toLowerCase().includes(q) ||
          c.competition_code.toLowerCase().includes(q) ||
          (c.venue_name && c.venue_name.toLowerCase().includes(q));
        if (!matchesName) return false;
      }
      if (selectedDay !== "ALL" && String(c.event_day) !== selectedDay) {
        return false;
      }
      if (selectedStatus !== "ALL" && c.status !== selectedStatus) {
        return false;
      }
      if (selectedFormat !== "ALL") {
        if (c.participation_format !== selectedFormat && c.participation_format !== "BOTH") {
          return false;
        }
      }
      return true;
    });
  }, [cutoffs, searchQuery, selectedDay, selectedStatus, selectedFormat]);

  // Handlers for Overrides
  const handleOpenExtend = (record: RegistrationCutoff) => {
    setSelectedRecord(record);
    // Default to +20 mins from current cutoff
    const baseTime = record.effective_cutoff_time || "10:00";
    const [h, m] = baseTime.split(":").map(Number);
    const newMins = (h * 60 + m + 20) % (24 * 60);
    const newH = Math.floor(newMins / 60).toString().padStart(2, "0");
    const newM = (newMins % 60).toString().padStart(2, "0");
    setNewCutoffTime(`${newH}:${newM}`);
    setOverrideReason("");
    setActiveModal("EXTEND");
  };

  const handleOpenReopen = (record: RegistrationCutoff) => {
    setSelectedRecord(record);
    const [h, m] = (record.scheduled_start_time || "10:00").split(":").map(Number);
    const newMins = (h * 60 + m + 15) % (24 * 60);
    const newH = Math.floor(newMins / 60).toString().padStart(2, "0");
    const newM = (newMins % 60).toString().padStart(2, "0");
    setNewCutoffTime(`${newH}:${newM}`);
    setOverrideReason("");
    setActiveModal("REOPEN");
  };

  const handleOpenManualClose = (record: RegistrationCutoff) => {
    setSelectedRecord(record);
    setOverrideReason("Early registration cap reached per Trust guidelines.");
    setActiveModal("MANUAL_CLOSE");
  };

  const handleOpenHistory = async (record: RegistrationCutoff) => {
    setSelectedRecord(record);
    try {
      const hist = await getCutoffHistoryAction(record.competition_id);
      setHistoryList(hist);
    } catch {
      setHistoryList([]);
    }
    setActiveModal("HISTORY");
  };

  // Submit Extension
  const handleSubmitExtend = async () => {
    if (!selectedRecord || !newCutoffTime || !overrideReason) {
      toast.error("Please fill in all required fields");
      return;
    }
    setSubmitting(true);
    try {
      const res = await extendCutoffAction({
        competition_id: selectedRecord.competition_id,
        schedule_id: selectedRecord.schedule_id,
        new_cutoff_time: newCutoffTime,
        reason: overrideReason,
      });
      if (res.success) {
        toast.success(`Registration deadline extended to ${newCutoffTime} IST`);
        setActiveModal("NONE");
        await loadData();
      } else {
        toast.error(res.error || "Extension failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Reopening
  const handleSubmitReopen = async () => {
    if (!selectedRecord || !newCutoffTime || !overrideReason) {
      toast.error("Please fill in all required fields");
      return;
    }
    setSubmitting(true);
    try {
      const res = await reopenCutoffAction({
        competition_id: selectedRecord.competition_id,
        schedule_id: selectedRecord.schedule_id,
        new_cutoff_time: newCutoffTime,
        reason: overrideReason,
      });
      if (res.success) {
        toast.success(`Registration reopened until ${newCutoffTime} IST`);
        setActiveModal("NONE");
        await loadData();
      } else {
        toast.error(res.error || "Reopening failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Manual Close
  const handleSubmitManualClose = async () => {
    if (!selectedRecord || !overrideReason) {
      toast.error("Reason is required");
      return;
    }
    setSubmitting(true);
    try {
      const res = await manualCloseCutoffAction({
        competition_id: selectedRecord.competition_id,
        schedule_id: selectedRecord.schedule_id,
        reason: overrideReason,
      });
      if (res.success) {
        toast.success("Registration manually closed");
        setActiveModal("NONE");
        await loadData();
      } else {
        toast.error(res.error || "Manual close failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Reset to Automatic Cutoff
  const handleResetToAuto = async (record: RegistrationCutoff) => {
    if (!confirm(`Revert override for ${record.competition_name_english} back to automatic cutoff?`)) {
      return;
    }
    try {
      const res = await resetCutoffToAutomaticAction({
        competition_id: record.competition_id,
        schedule_id: record.schedule_id,
      });
      if (res.success) {
        toast.success("Restored automatic T-10m cutoff");
        await loadData();
      } else {
        toast.error(res.error || "Reset failed");
      }
    } catch {
      toast.error("Reset failed");
    }
  };

  // Toggle Unscheduled Registration
  const handleToggleUnscheduled = async (record: RegistrationCutoff, allowed: boolean) => {
    try {
      const res = await toggleUnscheduledRegistrationAction({
        competition_id: record.competition_id,
        allow_unscheduled: allowed,
        reason: allowed
          ? "Explicit administrative override permitting unscheduled registration"
          : "Administrative policy disallowing unscheduled registration",
      });
      if (res.success) {
        toast.success(allowed ? "Unscheduled registration enabled" : "Unscheduled registration disabled");
        await loadData();
      } else {
        toast.error(res.error || "Toggle failed");
      }
    } catch {
      toast.error("Failed to update setting");
    }
  };

  // Simulation Tool: Set quick reference test scenarios
  const handleSimulateScenario = async (scenario: string) => {
    let iso: string | null = null;
    if (scenario === "DAY1_OPEN") {
      iso = "2026-12-17T08:50:00+05:30"; // Bhagavad Gita start 09:30, cutoff 09:20 -> 30 mins before cutoff -> OPEN
    } else if (scenario === "DAY1_CLOSING_SOON") {
      iso = "2026-12-17T09:12:00+05:30"; // 8 mins before 09:20 cutoff -> CLOSING SOON (10m)
    } else if (scenario === "DAY1_FIVE_MINS") {
      iso = "2026-12-17T09:17:30+05:30"; // 2.5 mins before 09:20 cutoff -> 5 MINUTES LEFT
    } else if (scenario === "DAY1_CLOSED") {
      iso = "2026-12-17T09:25:00+05:30"; // 5 mins after 09:20 cutoff -> CLOSED
    } else if (scenario === "LIVE") {
      iso = null;
    }

    const res = await setSimulatedReferenceTimeAction(iso);
    if (res.success) {
      toast.info(
        scenario === "LIVE" ? "Restored live server clock" : `Simulated clock set: ${res.serverTime.ist_formatted}`
      );
      await loadData();
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Competition ID",
      "Competition Name",
      "Event Day",
      "Venue",
      "Start Time",
      "Automatic Cutoff",
      "Effective Cutoff",
      "Override Type",
      "Status",
      "Accepting Registrations",
    ];

    const rows = filteredCutoffs.map((c) => [
      c.competition_code,
      c.competition_name_english,
      `Day ${c.event_day || "Unscheduled"}`,
      c.venue_name || "Unassigned",
      c.scheduled_start_time || "N/A",
      c.automatic_cutoff_time || "N/A",
      c.effective_cutoff_time || "N/A",
      c.override_type,
      c.status,
      c.is_accepting_registrations ? "YES" : "NO",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.map((val) => `"${val}"`).join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `registration_cutoffs_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Live Clock Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-xl border border-[#E8EAE8] shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-[#829B91]/15 text-[#2D5A43]">
              Phase 9 Automation
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-mono text-slate-500">Asia/Kolkata (IST +05:30)</span>
          </div>
          <h1 className="text-2xl font-bold text-[#292D32] tracking-tight">
            Registration Automation & Cutoff Management
          </h1>
          <p className="text-sm text-[#737B80] mt-0.5">
            Automatic T-10m cutoff enforcement, real-time status progression, and administrative override console.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export Cutoffs CSV
          </button>
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 rounded-lg border border-slate-200 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Simulation / Testing Toolbar */}
      <div className="bg-[#EAF0F6]/70 border border-[#BEE3F8] rounded-xl p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#2C5282]" />
          <span className="font-semibold text-[#2C5282]">Authoritative Server Time:</span>
          <span className="font-mono font-bold bg-white px-2 py-0.5 rounded text-slate-800 border border-slate-200">
            {serverTimeInfo?.ist_formatted || "Synchronizing..."} IST
          </span>
          {serverTimeInfo?.simulated && (
            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">
              Simulation Mode Active
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-500 font-medium">Live Test States:</span>
          <button
            onClick={() => handleSimulateScenario("DAY1_OPEN")}
            className="px-2.5 py-1 rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 transition"
          >
            Test OPEN
          </button>
          <button
            onClick={() => handleSimulateScenario("DAY1_CLOSING_SOON")}
            className="px-2.5 py-1 rounded bg-[#F4F0E8] hover:bg-[#eae4d5] border border-[#D4C3A3] text-[#8C6D23] font-medium transition"
          >
            Test CLOSING SOON (10m)
          </button>
          <button
            onClick={() => handleSimulateScenario("DAY1_FIVE_MINS")}
            className="px-2.5 py-1 rounded bg-[#F7ECE7] hover:bg-[#eedbd3] border border-[#E8C2B5] text-[#A64B2A] font-medium transition"
          >
            Test 5 MINS LEFT
          </button>
          <button
            onClick={() => handleSimulateScenario("DAY1_CLOSED")}
            className="px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-medium transition"
          >
            Test CLOSED
          </button>
          {serverTimeInfo?.simulated && (
            <button
              onClick={() => handleSimulateScenario("LIVE")}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-900 text-white font-medium transition"
            >
              Reset to Live Clock
            </button>
          )}
        </div>
      </div>

      {/* 2. Summary KPI Cards (8 Metrics) */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-[#E8EAE8] shadow-sm">
          <p className="text-[11px] font-medium text-slate-500">Total Contests</p>
          <p className="text-xl font-bold text-[#292D32] mt-0.5">{stats?.total_competitions ?? cutoffs.length}</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-[#829B91]/30 bg-[#E8F0EB]/30 shadow-sm">
          <p className="text-[11px] font-medium text-[#2D5A43]">Open</p>
          <p className="text-xl font-bold text-[#2D5A43] mt-0.5">{stats?.open_count ?? 0}</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-[#D4C3A3] bg-[#F4F0E8]/40 shadow-sm">
          <p className="text-[11px] font-medium text-[#8C6D23]">Closing Soon</p>
          <p className="text-xl font-bold text-[#8C6D23] mt-0.5">{stats?.closing_soon_count ?? 0}</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-[#E8C2B5] bg-[#F7ECE7]/40 shadow-sm">
          <p className="text-[11px] font-medium text-[#A64B2A]">5 Mins Left</p>
          <p className="text-xl font-bold text-[#A64B2A] mt-0.5">{stats?.five_minutes_count ?? 0}</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-rose-200 bg-rose-50/40 shadow-sm">
          <p className="text-[11px] font-medium text-rose-700">Closed</p>
          <p className="text-xl font-bold text-rose-700 mt-0.5">{stats?.closed_count ?? 0}</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-[#BEE3F8] bg-[#EAF0F6]/40 shadow-sm">
          <p className="text-[11px] font-medium text-[#2C5282]">Extended</p>
          <p className="text-xl font-bold text-[#2C5282] mt-0.5">{stats?.extended_count ?? 0}</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-teal-200 bg-teal-50/40 shadow-sm">
          <p className="text-[11px] font-medium text-teal-800">Reopened</p>
          <p className="text-xl font-bold text-teal-800 mt-0.5">{stats?.reopened_count ?? 0}</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-rose-200 shadow-sm">
          <p className="text-[11px] font-medium text-slate-500">Manually Closed</p>
          <p className="text-xl font-bold text-slate-800 mt-0.5">{stats?.manually_closed_count ?? 0}</p>
        </div>
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#E8EAE8] shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search competition, code, venue..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-[#829B91]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Day Filter */}
          <select
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700"
          >
            <option value="ALL">All Event Days</option>
            <option value="1">Day 1 (17 Dec)</option>
            <option value="2">Day 2 (18 Dec)</option>
            <option value="3">Day 3 (19 Dec)</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="CLOSING_SOON">Closing Soon</option>
            <option value="FIVE_MINUTES_LEFT">5 Minutes Left</option>
            <option value="CLOSED">Closed</option>
            <option value="EXTENDED">Extended</option>
            <option value="REOPENED">Reopened</option>
            <option value="MANUALLY_CLOSED">Manually Closed</option>
          </select>

          {/* Format Filter */}
          <select
            value={selectedFormat}
            onChange={(e) => setSelectedFormat(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700"
          >
            <option value="ALL">All Formats</option>
            <option value="INDIVIDUAL">Individual</option>
            <option value="GROUP">Group / Team</option>
          </select>

          {(searchQuery || selectedDay !== "ALL" || selectedStatus !== "ALL" || selectedFormat !== "ALL") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedDay("ALL");
                setSelectedStatus("ALL");
                setSelectedFormat("ALL");
              }}
              className="text-xs text-rose-600 hover:underline px-2 py-1"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 4. Cutoff Master Table */}
      <div className="bg-white rounded-xl border border-[#E8EAE8] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-[#E8EAE8] text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Competition</th>
                <th className="py-3 px-3">Day & Venue</th>
                <th className="py-3 px-3">Start Time</th>
                <th className="py-3 px-3">Auto Cutoff (T-10m)</th>
                <th className="py-3 px-3">Effective Cutoff</th>
                <th className="py-3 px-4">Remaining Time</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Admin Control Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAE8]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#829B91]" />
                    Loading registration cutoffs...
                  </td>
                </tr>
              ) : filteredCutoffs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No competition cutoffs match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredCutoffs.map((record) => {
                  return (
                    <tr key={record.id} className="hover:bg-slate-50/80 transition">
                      {/* 1. Competition Name & Telugu */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{record.competition_name_english}</div>
                        <div className="text-[11px] text-slate-500 font-telugu">{record.competition_name_telugu}</div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="font-mono text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                            {record.competition_code}
                          </span>
                          <span className="text-[10px] text-slate-500 uppercase px-1.5 py-0.5 rounded bg-slate-100">
                            {record.participation_format}
                          </span>
                        </div>
                      </td>

                      {/* 2. Day & Venue */}
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">
                          {record.event_day ? `Day ${record.event_day}` : "Unscheduled"}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[140px]">{record.venue_name || "Stage pending"}</span>
                        </div>
                      </td>

                      {/* 3. Start Time */}
                      <td className="py-3 px-3">
                        {record.scheduled_start_time ? (
                          <div className="font-mono font-semibold text-slate-800">
                            {record.scheduled_start_time} IST
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Not set</span>
                        )}
                      </td>

                      {/* 4. Automatic Cutoff (T-10m) */}
                      <td className="py-3 px-3">
                        {record.automatic_cutoff_time ? (
                          <div className="font-mono text-slate-700">
                            {record.automatic_cutoff_time} IST
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No schedule</span>
                        )}
                      </td>

                      {/* 5. Effective Cutoff */}
                      <td className="py-3 px-3">
                        {record.effective_cutoff_time ? (
                          <div>
                            <span className="font-mono font-bold text-slate-900">
                              {record.effective_cutoff_time} IST
                            </span>
                            {record.override_type !== "NONE" && (
                              <span className="block text-[10px] font-semibold text-amber-700 mt-0.5 uppercase">
                                [{record.override_type.replace("_", " ")}]
                              </span>
                            )}
                          </div>
                        ) : record.allow_unscheduled_registration ? (
                          <span className="text-xs font-semibold text-[#2D5A43]">OPEN (Unscheduled)</span>
                        ) : (
                          <span className="text-xs font-medium text-slate-400">BLOCKED</span>
                        )}
                      </td>

                      {/* 6. Remaining Time (Countdown) */}
                      <td className="py-3 px-4 min-w-[150px]">
                        <CountdownTimer
                          effectiveCutoffAt={record.effective_cutoff_at ?? null}
                          scheduledStartTime={record.scheduled_start_time ?? null}
                          initialStatus={record.status}
                          overrideType={record.override_type}
                          isAcceptingRegistrations={record.is_accepting_registrations}
                          allowUnscheduled={record.allow_unscheduled_registration}
                        />
                      </td>

                      {/* 7. Status Pill */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                            record.is_accepting_registrations
                              ? "bg-[#E8F0EB] text-[#2D5A43]"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {record.is_accepting_registrations ? "Accepting" : "Rejected"}
                        </span>
                      </td>

                      {/* 8. Action Controls */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {/* If unscheduled */}
                          {!record.schedule_id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() =>
                                  handleToggleUnscheduled(record, !record.allow_unscheduled_registration)
                                }
                                className={`px-2 py-1 text-[11px] font-medium rounded border transition ${
                                  record.allow_unscheduled_registration
                                    ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                                    : "bg-[#E8F0EB] text-[#2D5A43] border-[#829B91]/40 hover:bg-[#E8F0EB]/80"
                                }`}
                              >
                                {record.allow_unscheduled_registration ? "Disable Reg" : "Enable Reg"}
                              </button>
                            </div>
                          ) : (
                            <>
                              {/* If currently closed or manually closed -> Show Reopen */}
                              {record.status === "CLOSED" || record.status === "MANUALLY_CLOSED" ? (
                                <button
                                  onClick={() => handleOpenReopen(record)}
                                  className="px-2 py-1 text-[11px] font-semibold rounded bg-[#E8F0EB] hover:bg-[#d8e7dc] text-[#2D5A43] border border-[#829B91]/30 transition"
                                >
                                  Reopen
                                </button>
                              ) : (
                                <>
                                  {/* If Open -> Show Extend & Manual Close */}
                                  <button
                                    onClick={() => handleOpenExtend(record)}
                                    className="px-2 py-1 text-[11px] font-medium rounded bg-[#EAF0F6] hover:bg-[#dbe7f3] text-[#2C5282] border border-[#BEE3F8] transition"
                                  >
                                    Extend
                                  </button>
                                  <button
                                    onClick={() => handleOpenManualClose(record)}
                                    className="px-2 py-1 text-[11px] font-medium rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition"
                                  >
                                    Close
                                  </button>
                                </>
                              )}

                              {/* Reset Override if active */}
                              {record.override_type !== "NONE" && (
                                <button
                                  onClick={() => handleResetToAuto(record)}
                                  title="Reset to automatic cutoff"
                                  className="px-2 py-1 text-[11px] font-medium rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition"
                                >
                                  Reset
                                </button>
                              )}
                            </>
                          )}

                          {/* History */}
                          <button
                            onClick={() => handleOpenHistory(record)}
                            title="View cutoff audit history"
                            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: EXTEND REGISTRATION DEADLINE */}
      {/* ========================================================================= */}
      {activeModal === "EXTEND" && selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full border border-slate-200 overflow-hidden animate-in fade-in duration-200">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#829B91]" />
                Extend Registration Deadline
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {selectedRecord.competition_name_english} ({selectedRecord.competition_code})
              </p>
            </div>

            <div className="p-5 space-y-4">
              <div className="bg-[#EAF0F6]/50 p-3 rounded-lg border border-[#BEE3F8] text-xs space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Current Cutoff:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {selectedRecord.effective_cutoff_time} IST
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Scheduled Competition Start:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {selectedRecord.scheduled_start_time} IST
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Extended Cutoff Time (IST, 24h format):
                </label>
                <input
                  type="time"
                  value={newCutoffTime}
                  onChange={(e) => setNewCutoffTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#829B91]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Administrative Reason (Required for Audit):
                </label>
                <textarea
                  rows={3}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="e.g. Granted 15-minute extension due to heavy spot registration queue at Registration Desk 3."
                  className="w-full p-2.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#829B91]"
                />
              </div>

              <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-[11px] text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  The new deadline will immediately take effect across all registration forms and API endpoints. All
                  submissions will be accepted until this new time.
                </span>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => setActiveModal("NONE")}
                disabled={submitting}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitExtend}
                disabled={submitting}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#829B91] hover:bg-[#71877e] rounded-lg shadow-sm transition flex items-center gap-1.5"
              >
                {submitting ? "Saving..." : "Confirm Extension"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: REOPEN REGISTRATION */}
      {/* ========================================================================= */}
      {activeModal === "REOPEN" && selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full border border-slate-200 overflow-hidden animate-in fade-in duration-200">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#2D5A43]" />
                Reopen Registration
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {selectedRecord.competition_name_english} ({selectedRecord.competition_code})
              </p>
            </div>

            <div className="p-5 space-y-4">
              <div className="bg-rose-50 p-3 rounded-lg border border-rose-200 text-xs">
                <div className="text-rose-800 font-medium">Registration is currently CLOSED.</div>
                <div className="text-[11px] text-rose-600 mt-0.5">
                  Reopening will allow new pre-registrations and spot registrations to be accepted until the new deadline.
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Closing Deadline (IST, 24h format):
                </label>
                <input
                  type="time"
                  value={newCutoffTime}
                  onChange={(e) => setNewCutoffTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#829B91]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Reopening (Required for Audit):
                </label>
                <textarea
                  rows={3}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="e.g. Accommodating outstation school contingent from Vizianagaram delayed by traffic."
                  className="w-full p-2.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#829B91]"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => setActiveModal("NONE")}
                disabled={submitting}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitReopen}
                disabled={submitting}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#2D5A43] hover:bg-[#234735] rounded-lg shadow-sm transition flex items-center gap-1.5"
              >
                {submitting ? "Reopening..." : "Reopen Registration"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: MANUALLY CLOSE REGISTRATION */}
      {/* ========================================================================= */}
      {activeModal === "MANUAL_CLOSE" && selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full border border-slate-200 overflow-hidden animate-in fade-in duration-200">
            <div className="p-5 border-b border-slate-100 bg-rose-50/50">
              <h3 className="text-base font-bold text-rose-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-rose-600" />
                Manually Close Registration Early
              </h3>
              <p className="text-xs text-rose-700 mt-1">
                {selectedRecord.competition_name_english} ({selectedRecord.competition_code})
              </p>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-600">
                Are you sure you want to close registrations early? This will immediately reject any further spot or
                pre-registrations for this competition.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Early Closure (Required):
                </label>
                <textarea
                  rows={3}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="e.g. Stage call sheet finalized early; backstage preparations starting."
                  className="w-full p-2.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => setActiveModal("NONE")}
                disabled={submitting}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitManualClose}
                disabled={submitting}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition"
              >
                {submitting ? "Closing..." : "Confirm Manual Closure"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: CUTOFF AUDIT HISTORY */}
      {/* ========================================================================= */}
      {activeModal === "HISTORY" && selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full border border-slate-200 overflow-hidden animate-in fade-in duration-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <History className="w-4 h-4 text-[#829B91]" />
                  Registration Cutoff Audit History
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedRecord.competition_name_english} ({selectedRecord.competition_code})
                </p>
              </div>
              <button
                onClick={() => setActiveModal("NONE")}
                className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="p-5 max-h-[450px] overflow-y-auto">
              {historyList.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  No historical cutoff override events recorded for this competition.
                </p>
              ) : (
                <div className="relative border-l-2 border-slate-200 ml-3 space-y-6">
                  {historyList.map((item) => (
                    <div key={item.id} className="relative pl-6">
                      <div className="absolute -left-1.5 top-1 w-3 h-3 rounded-full bg-[#829B91] border-2 border-white" />
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800 px-2 py-0.5 rounded bg-slate-100 uppercase">
                          {item.action_type.replace(/_/g, " ")}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(item.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 mt-1.5 font-medium">{item.reason}</p>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                        <span>
                          By: <strong className="text-slate-700">{item.performed_by}</strong>
                        </span>
                        {item.new_cutoff_at && (
                          <span>
                            Effective Cutoff:{" "}
                            <span className="font-mono text-slate-700 font-bold">
                              {item.new_cutoff_at.slice(11, 16)} IST
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setActiveModal("NONE")}
                className="px-4 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 transition"
              >
                Close History
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
