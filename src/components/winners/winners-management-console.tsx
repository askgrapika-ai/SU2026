"use client";

import React, { useState, useEffect, useMemo, useTransition } from "react";
import {
  Trophy,
  Award,
  Medal,
  Send,
  MessageSquare,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Printer,
  Search,
  Filter,
  RefreshCw,
  Trash2,
  ExternalLink,
  Sparkles,
  UserCheck,
  Phone,
  School,
  ChevronRight,
  Info,
  Calendar,
  Share2,
  X,
  Pencil,
} from "lucide-react";
import {
  Winner,
  WinnerStats,
  PrizeRank,
  WhatsAppDeliveryStatus,
} from "@/types/winner";
import { Competition, Registration } from "@/types/registration";
import {
  getWinnersAction,
  getEligibleParticipantsAction,
  declareWinnerAction,
  updateWinnerAction,
  dispatchWinnerWhatsAppAction,
  markWinnerWhatsAppManualSentAction,
  removeWinnerAction,
  dispatchAllPendingWhatsAppAction,
} from "@/lib/winners/actions";
import { compareWinnersWithinCompetition, getWinnerSectionInfo } from "@/lib/winners/grouping";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface WinnersManagementConsoleProps {
  initialWinners: Winner[];
  initialStats: WinnerStats;
  competitions: Competition[];
  institutions?: Array<{ id: string; institution_name: string }>;
  canEditWinners: boolean;
}

interface WinnerEditFormValues {
  studentName: string;
  teamName: string;
  teamMembers: string;
  prizeRank: PrizeRank;
  className: string;
  institutionName: string;
}

interface TeamEditParts {
  teamName: string;
  teamMembers: string;
  format: "named-members" | "count" | "members" | "name";
  memberCount: number | null;
}

function isTeamWinner(winner: Winner): boolean {
  return (
    (winner.class_name || "").toLowerCase().includes("team") ||
    (winner.remarks || "").toLowerCase().includes("group") ||
    winner.student_name.includes(",") ||
    /\b(group|team)\b|\(duet\)/i.test(winner.student_name)
  );
}

function parseTeamEditParts(winner: Winner): TeamEditParts {
  const namedMembers = winner.student_name.match(/^(.*?)\s*\((\d+)\s+members?:\s*(.*?)\)$/i);
  if (namedMembers) {
    return {
      teamName: namedMembers[1],
      teamMembers: namedMembers[3],
      format: "named-members",
      memberCount: Number(namedMembers[2]),
    };
  }

  const counted = winner.student_name.match(/^(.*?)\s*\((\d+)\s+members?\)$/i);
  if (counted) {
    return {
      teamName: counted[1],
      teamMembers: "",
      format: "count",
      memberCount: Number(counted[2]),
    };
  }

  if (winner.student_name.includes(",")) {
    return {
      teamName: "",
      teamMembers: winner.student_name,
      format: "members",
      memberCount: null,
    };
  }

  return {
    teamName: winner.student_name,
    teamMembers: "",
    format: "name",
    memberCount: null,
  };
}

function getEditedWinnerName(
  winner: Winner,
  form: WinnerEditFormValues,
  isTeam: boolean
): string {
  if (!isTeam) return form.studentName.trim();

  const original = parseTeamEditParts(winner);
  const teamName = form.teamName.trim();
  const membersUnchanged = form.teamMembers === original.teamMembers;
  const teamNameUnchanged = teamName === original.teamName;
  if (membersUnchanged && teamNameUnchanged) return winner.student_name;

  const teamMembers = form.teamMembers
    .split(/[,\n;]+/)
    .map((member) => member.trim())
    .filter(Boolean)
    .join(", ");
  if (!teamName) return teamMembers;
  if (!teamMembers) {
    return original.format === "count"
      ? `${teamName} (${original.memberCount} members)`
      : teamName;
  }

  const memberCount =
    membersUnchanged && original.memberCount !== null
      ? original.memberCount
      : teamMembers.split(", ").length;
  const memberLabel = original.format === "count" ? "members" : "Members";
  return `${teamName} (${memberCount} ${memberLabel}: ${teamMembers})`;
}

export default function WinnersManagementConsole({
  initialWinners,
  initialStats,
  competitions,
  institutions = [],
  canEditWinners,
}: WinnersManagementConsoleProps) {
  const [winners, setWinners] = useState<Winner[]>(initialWinners);
  const [stats, setStats] = useState<WinnerStats>(initialStats);
  const [activeTab, setActiveTab] = useState<"roster" | "assign" | "announcer">("roster");
  const [isPending, startTransition] = useTransition();

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [filterComp, setFilterComp] = useState<string>("ALL");
  const [filterInstitution, setFilterInstitution] = useState<string>("ALL");
  const [filterCategory, setFilterCategory] = useState<string>("ALL");
  const [filterPrize, setFilterPrize] = useState<string>("ALL");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [winnerPage, setWinnerPage] = useState(1);
  const WINNERS_PAGE_SIZE = 20;

  const totalWinnerPages = Math.max(1, Math.ceil(winners.length / WINNERS_PAGE_SIZE));
  const safeWinnerPage = Math.min(winnerPage, totalWinnerPages);
  const paginatedWinners = winners.slice(
    (safeWinnerPage - 1) * WINNERS_PAGE_SIZE,
    safeWinnerPage * WINNERS_PAGE_SIZE
  );

  React.useEffect(() => {
    setWinnerPage(1);
  }, [searchQuery, filterComp, filterInstitution, filterCategory, filterPrize, filterStatus, winners.length]);

  // Assignment Form State
  const [selectedCompId, setSelectedCompId] = useState<string>(competitions[0]?.id || "");
  const selectedCompetition = competitions.find((c) => c.id === selectedCompId) || competitions[0];
  const [selectedCategory, setSelectedCategory] = useState<string>(
    selectedCompetition?.eligible_categories?.[0] || "Sub Juniors"
  );
  const [eligibleContestants, setEligibleContestants] = useState<Registration[]>([]);
  const [loadingContestants, setLoadingContestants] = useState(false);
  const [selectedRegId, setSelectedRegId] = useState<string>("");
  const [contestantSearchQuery, setContestantSearchQuery] = useState<string>("");
  const [assignSchoolFilter, setAssignSchoolFilter] = useState<string>("ALL");
  const [selectedPrize, setSelectedPrize] = useState<PrizeRank>("1ST_PRIZE");
  const [scoreInput, setScoreInput] = useState<string>("");
  const [judgeRemarks, setJudgeRemarks] = useState<string>("");
  const [dispatchNow, setDispatchNow] = useState<boolean>(true);

  const rosterSchoolOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    for (const inst of institutions) {
      map.set(inst.id, { id: inst.id, name: inst.institution_name });
    }
    for (const w of initialWinners) {
      if (w.institution_id && !map.has(w.institution_id)) {
        map.set(w.institution_id, { id: w.institution_id, name: w.institution_name });
      }
    }
    for (const w of winners) {
      if (w.institution_id && !map.has(w.institution_id)) {
        map.set(w.institution_id, { id: w.institution_id, name: w.institution_name });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [institutions, initialWinners, winners]);

  const assignSchoolOptions = useMemo(() => {
    const map = new Map<string, { key: string; name: string; count: number }>();
    for (const r of eligibleContestants) {
      const key = (r.institution_id || r.institution_name).trim();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { key, name: r.institution_name, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [eligibleContestants]);

  const filteredContestants = useMemo(() => {
    const q = contestantSearchQuery.trim().toLowerCase();
    return eligibleContestants.filter((r) => {
      if (assignSchoolFilter !== "ALL") {
        const key = (r.institution_id || r.institution_name).trim();
        if (key !== assignSchoolFilter) return false;
      }
      if (!q) return true;
      const st = r.students?.[0];
      const name = (r.team ? `${r.team.team_name} ${r.team.team_leader_name || ""}` : st?.student_name || "").toLowerCase();
      const token = (r.token_number || "").toLowerCase();
      const regCode = (r.registration_code || "").toLowerCase();
      const school = (r.institution_name || "").toLowerCase();
      const phone = (st?.parent_phone || "").toLowerCase();
      const memberNames = (r.team?.members?.map((m) => m.student_name).join(" ") || "").toLowerCase();
      return (
        name.includes(q) ||
        token.includes(q) ||
        regCode.includes(q) ||
        school.includes(q) ||
        phone.includes(q) ||
        memberNames.includes(q)
      );
    });
  }, [eligibleContestants, contestantSearchQuery, assignSchoolFilter]);

  const selectedContestant = useMemo(
    () => eligibleContestants.find((r) => r.id === selectedRegId) || null,
    [eligibleContestants, selectedRegId]
  );

  // Status Alerts & Modals
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [bulkDispatching, setBulkDispatching] = useState(false);
  const [editingWinner, setEditingWinner] = useState<Winner | null>(null);
  const [editForm, setEditForm] = useState<WinnerEditFormValues | null>(null);

  const showToast = (type: "success" | "error" | "info", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 5000);
  };

  const refreshWinners = () => {
    startTransition(async () => {
      const res = await getWinnersAction({
        query: searchQuery,
        competitionId: filterComp,
        institutionId: filterInstitution,
        categoryName: filterCategory,
        prizeRank: filterPrize as any,
        whatsappStatus: filterStatus as any,
      });
      if (res.success && res.data) {
        setWinners(res.data);
        if (res.stats) setStats(res.stats);
      }
    });
  };

  useEffect(() => {
    refreshWinners();
  }, [searchQuery, filterComp, filterInstitution, filterCategory, filterPrize, filterStatus]);

  // Load eligible contestants when competition or category changes in Assign tab
  useEffect(() => {
    if (selectedCompetition) {
      // Auto-adjust category if not eligible
      if (!selectedCompetition.eligible_categories.includes(selectedCategory as any)) {
        setSelectedCategory(selectedCompetition.eligible_categories[0] || "Sub Juniors");
      }
    }
  }, [selectedCompId]);

  useEffect(() => {
    if (selectedCompId && selectedCategory) {
      setLoadingContestants(true);
      setContestantSearchQuery("");
      setAssignSchoolFilter("ALL");
      setSelectedRegId("");
      getEligibleParticipantsAction(selectedCompId, selectedCategory).then((res) => {
        setLoadingContestants(false);
        if (res.success && res.data) {
          setEligibleContestants(res.data);
        }
      });
    }
  }, [selectedCompId, selectedCategory]);

  const handleDeclareWinner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompId || !selectedRegId) {
      showToast("error", "Please select a competition and a contestant.");
      return;
    }

    startTransition(async () => {
      const res = await declareWinnerAction({
        competitionId: selectedCompId,
        categoryName: selectedCategory as any,
        registrationId: selectedRegId,
        prizeRank: selectedPrize,
        score: scoreInput ? parseFloat(scoreInput) : undefined,
        remarks: judgeRemarks,
        dispatchWhatsAppImmediately: dispatchNow,
      });

      if (res.success && res.data) {
        showToast(
          "success",
          `🎉 ${res.data.student_name} (${res.data.token_number}) successfully awarded ${res.data.prize_title_english}!`
        );
        refreshWinners();
        setActiveTab("roster");
        setScoreInput("");
        setJudgeRemarks("");
      } else {
        showToast("error", res.error || "Failed to assign winner.");
      }
    });
  };

  const handleSingleWhatsAppDispatch = async (winner: Winner) => {
    startTransition(async () => {
      const res = await dispatchWinnerWhatsAppAction(winner.id);
      if (res.success) {
        showToast("success", `✅ WhatsApp delivered to ${winner.student_name} (${winner.parent_phone})!`);
        refreshWinners();
      } else {
        showToast(
          "error",
          `Fast2SMS: ${res.error || ("message" in res ? res.message : "Error")}. Use the 1-Click WhatsApp link below as fallback!`
        );
        refreshWinners();
      }
    });
  };

  const handleBulkDispatch = async () => {
    setBulkDispatching(true);
    const res = await dispatchAllPendingWhatsAppAction();
    setBulkDispatching(false);
    if (res.success) {
      showToast(
        "success",
        `Dispatched WhatsApp to ${res.successful} winner(s). Failed: ${res.failed}.`
      );
      refreshWinners();
    } else {
      showToast("error", res.error || "Bulk dispatch failed.");
    }
  };

  const handleRemoveWinner = async (winner: Winner) => {
    if (confirm(`Are you sure you want to revoke ${winner.prize_title_english} for ${winner.student_name}?`)) {
      startTransition(async () => {
        const res = await removeWinnerAction(winner.id);
        if (res.success) {
          showToast("info", `Revoked prize assignment for ${winner.student_name}.`);
          refreshWinners();
        } else {
          showToast("error", res.error || "Failed to remove winner.");
        }
      });
    }
  };

  const openWinnerEditor = (winner: Winner) => {
    const isTeam = isTeamWinner(winner);
    const teamParts = isTeam ? parseTeamEditParts(winner) : null;
    setEditingWinner(winner);
    setEditForm({
      studentName: isTeam ? "" : winner.student_name,
      teamName: teamParts?.teamName || "",
      teamMembers: teamParts?.teamMembers || "",
      prizeRank: winner.prize_rank,
      className: winner.class_name || "",
      institutionName: winner.institution_name,
    });
  };

  const closeWinnerEditor = () => {
    setEditingWinner(null);
    setEditForm(null);
  };

  const handleSaveWinner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWinner || !editForm) return;

    const isTeam = isTeamWinner(editingWinner);
    const studentName = getEditedWinnerName(editingWinner, editForm, isTeam);
    if (!studentName) {
      showToast("error", isTeam ? "Team name or member names are required." : "Student name is required.");
      return;
    }

    startTransition(async () => {
      const result = await updateWinnerAction(editingWinner.id, {
        student_name: studentName,
        prize_rank: editForm.prizeRank,
        class_name: editForm.className,
        institution_name: editForm.institutionName,
      });

      if (!result.success || !result.data) {
        showToast("error", result.error || "Failed to update winner.");
        return;
      }

      closeWinnerEditor();
      showToast("success", "Winner changes saved.");
      refreshWinners();
    });
  };

  const getRankBadge = (rank: PrizeRank) => {
    switch (rank) {
      case "1ST_PRIZE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs">
            <Trophy className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
            1st Prize • ప్రథమ
          </span>
        );
      case "2ND_PRIZE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-slate-100 text-slate-800 border border-slate-300 shadow-2xs">
            <Medal className="w-3.5 h-3.5 text-slate-500 fill-slate-400" />
            2nd Prize • ద్వితీయ
          </span>
        );
      case "3RD_PRIZE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-amber-50 text-amber-950 border border-amber-200 shadow-2xs">
            <Award className="w-3.5 h-3.5 text-amber-700" />
            3rd Prize • తృతీయ
          </span>
        );
      case "CONSOLATION":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            Consolation • ప్రోత్సాహక
          </span>
        );
      case "4TH_PRIZE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
            <Award className="w-3.5 h-3.5 text-indigo-600" />
            4th Prize • చతుర్థ
          </span>
        );
      case "SPECIAL_ENCOURAGEMENT":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-800 border border-purple-200">
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            Special Encouragement
          </span>
        );
      case "SPECIAL_APPRECIATION":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-fuchsia-50 text-fuchsia-800 border border-fuchsia-200">
            <Sparkles className="w-3.5 h-3.5 text-fuchsia-600" />
            Special Appreciation
          </span>
        );
    }
  };

  const getWhatsAppBadge = (status: WhatsAppDeliveryStatus) => {
    switch (status) {
      case "SENT":
      case "MANUAL_SENT":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            Delivered
          </span>
        );
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
            <Clock className="w-3 h-3 text-amber-600" />
            Pending Dispatch
          </span>
        );
      case "FAILED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
            <AlertTriangle className="w-3 h-3 text-rose-600" />
            Dispatch Failed
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg border flex items-center gap-3 transition-all ${
            toastMessage.type === "success"
              ? "bg-emerald-50 text-emerald-900 border-emerald-300"
              : toastMessage.type === "error"
              ? "bg-rose-50 text-rose-900 border-rose-300"
              : "bg-blue-50 text-blue-900 border-blue-300"
          }`}
        >
          {toastMessage.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          ) : toastMessage.type === "error" ? (
            <AlertTriangle className="w-5 h-5 text-rose-600" />
          ) : (
            <Info className="w-5 h-5 text-blue-600" />
          )}
          <span className="text-sm font-semibold">{toastMessage.text}</span>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#800000] via-[#5c0000] to-[#3a0000] text-white p-6 rounded-2xl shadow-md border border-amber-500/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-200 text-xs font-bold mb-2">
              <Trophy className="w-3.5 h-3.5" />
              <span>Official Festival Results & Award Dispatch</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black font-telugu text-amber-200 tracking-tight">
              విజేతల ఎంపిక & వాట్సాప్ ప్రకటన
            </h1>
            <p className="text-sm text-amber-100/80 mt-1">
              Bharatiya Samskruti Utsav 2026 • Official Prize Management, Judge Declarations & Instant Fast2SMS WhatsApp Alerts
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("assign")}
              className="px-4 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-md hover:brightness-105 transition-all flex items-center gap-2"
            >
              <Award className="w-4 h-4 text-slate-950" />
              <span>Add Winner</span>
            </button>
            <button
              onClick={() => setActiveTab("announcer")}
              className="px-4 py-2.5 rounded-xl font-bold text-sm bg-white/10 hover:bg-white/20 text-white border border-white/20 shadow-xs transition-all flex items-center gap-2"
            >
              <Printer className="w-4 h-4 text-amber-300" />
              <span>Announcer Sheet</span>
            </button>
          </div>
        </div>

        {/* Live Fast2SMS Connection Indicator */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between text-xs text-amber-200/90 gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Fast2SMS Cloud API: <strong>Connected</strong></span>
            <span>•</span>
            <span>Template: <code>festival_winner_alert</code></span>
          </div>
          <div className="text-white/80">
            Grand Prize Distribution: <strong>21 Dec 2026, 04:30 PM (Open Dias)</strong>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500">Total Winners</div>
          <div className="text-2xl font-black text-slate-900 mt-1 flex items-baseline gap-2">
            {stats.totalWinners}
            <span className="text-xs font-normal text-slate-400">declared</span>
          </div>
        </div>
        <div className="bg-amber-50/60 p-4 rounded-xl border border-amber-200/80 shadow-2xs">
          <div className="text-xs font-semibold text-amber-800 flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-600 fill-amber-500" /> 1st Prizes
          </div>
          <div className="text-2xl font-black text-amber-900 mt-1">{stats.firstPrizes}</div>
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-300/80 shadow-2xs">
          <div className="text-xs font-semibold text-slate-700 flex items-center gap-1">
            <Medal className="w-3.5 h-3.5 text-slate-500 fill-slate-400" /> 2nd Prizes
          </div>
          <div className="text-2xl font-black text-slate-800 mt-1">{stats.secondPrizes}</div>
        </div>
        <div className="bg-amber-50/40 p-4 rounded-xl border border-amber-200/60 shadow-2xs">
          <div className="text-xs font-semibold text-amber-700 flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-amber-600" /> 3rd Prizes
          </div>
          <div className="text-2xl font-black text-amber-900 mt-1">{stats.thirdPrizes}</div>
        </div>
        <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 shadow-2xs">
          <div className="text-xs font-semibold text-emerald-800 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp Sent
          </div>
          <div className="text-2xl font-black text-emerald-900 mt-1">{stats.whatsappSent}</div>
        </div>
        <div className="bg-rose-50/60 p-4 rounded-xl border border-rose-200 shadow-2xs">
          <div className="text-xs font-semibold text-rose-800 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-rose-600" /> Pending Send
          </div>
          <div className="text-2xl font-black text-rose-900 mt-1 flex items-center justify-between">
            <span>{stats.whatsappPending}</span>
            {stats.whatsappPending > 0 && (
              <button
                onClick={handleBulkDispatch}
                disabled={bulkDispatching}
                className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white shadow-2xs transition-all"
              >
                {bulkDispatching ? "Sending..." : "Send All"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 space-x-1">
        <button
          onClick={() => setActiveTab("roster")}
          className={`py-3 px-5 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === "roster"
              ? "border-[#800000] text-[#800000] bg-amber-50/40"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>Winners Roster & WhatsApp Control ({winners.length})</span>
        </button>
        <button
          onClick={() => setActiveTab("assign")}
          className={`py-3 px-5 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === "assign"
              ? "border-[#800000] text-[#800000] bg-amber-50/40"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Assign Winner From Judges Sheet</span>
        </button>
        <button
          onClick={() => setActiveTab("announcer")}
          className={`py-3 px-5 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === "announcer"
              ? "border-[#800000] text-[#800000] bg-amber-50/40"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          }`}
        >
          <Printer className="w-4 h-4" />
          <span>Stage Announcer Calling Sheet</span>
        </button>
      </div>

      {/* TAB 1: ROSTER & WHATSAPP CONTROL */}
      {activeTab === "roster" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative min-w-[220px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search student, token, phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#800000]/20 focus:border-[#800000]"
                />
              </div>

              {/* Competition Filter */}
              <select
                value={filterComp}
                onChange={(e) => setFilterComp(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white font-medium"
              >
                <option value="ALL">All Competitions</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.competition_code}: {c.name_english}
                  </option>
                ))}
              </select>

              {/* School / Institution Filter */}
              <select
                value={filterInstitution}
                onChange={(e) => setFilterInstitution(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white font-medium max-w-[230px]"
              >
                <option value="ALL">All Schools / Colleges ({rosterSchoolOptions.length})</option>
                {rosterSchoolOptions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name}
                  </option>
                ))}
              </select>

              {/* Category Filter */}
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white font-medium"
              >
                <option value="ALL">All Categories</option>
                <option value="Sub Juniors">Sub Juniors</option>
                <option value="Juniors - 1">Juniors - 1</option>
                <option value="Juniors - 2">Juniors - 2</option>
                <option value="Seniors">Seniors</option>
                <option value="Super Seniors">Super Seniors</option>
              </select>

              {/* Prize Filter */}
              <select
                value={filterPrize}
                onChange={(e) => setFilterPrize(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white font-medium"
              >
                <option value="ALL">All Prizes</option>
                <option value="1ST_PRIZE">1st Prize</option>
                <option value="2ND_PRIZE">2nd Prize</option>
                <option value="3RD_PRIZE">3rd Prize</option>
                <option value="4TH_PRIZE">4th Prize</option>
                <option value="CONSOLATION">Consolation</option>
                <option value="SPECIAL_ENCOURAGEMENT">Special Encouragement</option>
                <option value="SPECIAL_APPRECIATION">Special Appreciation</option>
              </select>

              {/* WhatsApp Status */}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white font-medium"
              >
                <option value="ALL">All WhatsApp Status</option>
                <option value="SENT">Delivered</option>
                <option value="PENDING">Pending Dispatch</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={refreshWinners}
                disabled={isPending}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-all"
                title="Refresh Winners List"
              >
                <RefreshCw className={`w-4 h-4 ${isPending ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Winners Roster (Zero Horizontal & Vertical Scroll) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            {winners.length === 0 ? (
              <div className="py-12 px-4 text-center text-slate-400">
                <Trophy className="w-10 h-10 mx-auto text-slate-300 mb-2 stroke-[1.5]" />
                <p className="font-semibold text-slate-600">No winners found matching filters</p>
                <p className="text-xs text-slate-400 mt-1">
                  Switch to the &quot;Add Winner&quot; tab to record results from judge scoring sheets.
                </p>
              </div>
            ) : (
              <>
                {/* Mobile / Tablet Card View */}
                <div className="lg:hidden divide-y divide-slate-100">
                  {paginatedWinners.map((winner) => (
                    <div key={winner.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {getRankBadge(winner.prize_rank)}
                          <span className="font-mono text-xs font-bold text-[#800000] bg-amber-100/60 px-2 py-0.5 rounded-md border border-amber-300/40">
                            Token: {winner.token_number}
                          </span>
                        </div>
                        {getWhatsAppBadge(winner.whatsapp_status)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 text-sm break-words">
                          {winner.student_name}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 break-words">
                          <School className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{winner.institution_name}</span>
                        </div>
                        <div className="text-xs text-slate-600 font-mono flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span>{winner.parent_phone ? `+91 ${winner.parent_phone}` : "No phone on file"}</span>
                        </div>
                      </div>
                      <div className="text-xs text-slate-700 bg-slate-50 rounded-lg p-2.5 border border-slate-100 space-y-1">
                        <div className="font-bold text-slate-800 break-words">
                          {winner.competition_name_english}
                        </div>
                        <div className="font-telugu text-xs text-[#800000]">
                          {winner.competition_name_telugu}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                          <span className="font-semibold">
                            {(() => {
                              const sec = getWinnerSectionInfo(winner);
                              const scope = sec.hideCategoryLabel
                                ? sec.sectionLabel
                                : winner.category_name;
                              return [scope, winner.class_name, `Day ${winner.event_day}`]
                                .filter(Boolean)
                                .join(" • ");
                            })()}
                          </span>
                          {winner.score ? (
                            <span className="font-bold text-[#800000]">Score: {winner.score}/30</span>
                          ) : null}
                        </div>
                        {winner.remarks && (
                          <p className="italic text-slate-500 text-[11px] break-words">
                            &quot;{winner.remarks}&quot;
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {winner.parent_phone ? (
                          <a
                            href={`https://wa.me/91${winner.parent_phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                              `🚩 భారతీయ సంస్కృతి ఉత్సవ్ - 2026 🚩\nఆకొండి సింహాచలం పబ్లిక్ ట్రస్ట్, అమలాపురం\n━━━━━━━━━━━━━━━━━━━━\n🎉 అభినందనలు! CONGRATULATIONS! 🎉\n\nప్రియమైన ${winner.student_name},\nభారతీయ సంస్కృతి ఉత్సవ్ - 2026 పోటీలలో మీరు విశేష ప్రతిభ కనబరిచి విజేతగా నిలిచారు!\n\n🏆 బహుమతి / Prize: ${winner.prize_title_english} (${winner.prize_title_telugu})\n🎭 పోటీ / Event: ${winner.competition_name_english} (${winner.competition_name_telugu})\n📚 విభాగం / Category: ${winner.category_name}\n🏫 పాఠశాల / School: ${winner.institution_name}\n🎫 టోకెన్ / Token: ${winner.token_number}\n\n✨ బహుమతి ప్రదానోత్సవ కార్యక్రమం:\n📅 తేది: 21 డిసెంబర్ 2026 (సాయంత్రం 04:30 గంటలకు)\n📍 వేదిక: Open Dias, అమలాపురం\n\nవిజేతలకు ప్రశంసా పత్రం మరియు జ్ఞాపిక అందజేయబడును. సకుటుంబ సపరివార సమేతంగా విచ్చేయగలరు.\n\n— నిర్వాహక కమిటీ, ఆకొండి సింహాచలం పబ్లిక్ ట్రస్ట్\n📞 వివరాలకు సంప్రదించండి: 98854 50524`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => markWinnerWhatsAppManualSentAction(winner.id)}
                            className="flex-1 justify-center px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#25D366] hover:bg-[#128C7E] text-white shadow-2xs transition-all flex items-center gap-1"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Open in WhatsApp</span>
                          </a>
                        ) : (
                          <span className="flex-1 text-center px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-500">
                            No Phone
                          </span>
                        )}
                        <button
                          onClick={() => handleSingleWhatsAppDispatch(winner)}
                          disabled={isPending}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white shadow-2xs transition-all flex items-center gap-1"
                        >
                          <Send className="w-3 h-3 text-amber-300" />
                          <span>Cloud API</span>
                        </button>
                        {canEditWinners && (
                          <button
                            type="button"
                            onClick={() => openWinnerEditor(winner)}
                            disabled={isPending}
                            aria-label={`Edit ${winner.student_name}`}
                            title="Edit winner"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-amber-50 text-[#800000] transition-all"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleRemoveWinner(winner)}
                          disabled={isPending}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600 transition-all"
                          title="Revoke Prize"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Fixed-Width Table (Zero Horizontal Scroll) */}
                <div className="hidden lg:block">
                  <table className="w-full table-fixed text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                        <th className="py-3 px-3 w-[16%]">Prize & Token</th>
                        <th className="py-3 px-3 w-[23%]">Contestant & School</th>
                        <th className="py-3 px-3 w-[24%]">Competition & Score</th>
                        <th className="py-3 px-3 w-[15%]">WhatsApp Status</th>
                        <th className="py-3 px-3 w-[22%] text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedWinners.map((winner) => (
                        <tr key={winner.id} className="hover:bg-amber-50/30 transition-colors">
                          <td className="py-3 px-3 align-top">
                            <div className="space-y-1.5">
                              {getRankBadge(winner.prize_rank)}
                              <div className="font-mono text-[11px] font-bold text-[#800000] bg-amber-100/60 px-2 py-0.5 rounded-md inline-block border border-amber-300/40 break-all">
                                {winner.token_number}
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-3 align-top">
                            <div className="font-bold text-slate-900 text-sm break-words">
                              {winner.student_name}
                            </div>
                            <div className="text-xs text-slate-500 flex items-start gap-1 mt-0.5">
                              <School className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                              <span className="break-words">{winner.institution_name}</span>
                            </div>
                            <div className="text-xs text-slate-600 font-mono flex items-center gap-1 mt-1">
                              <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span>{winner.parent_phone ? `+91 ${winner.parent_phone}` : "No phone"}</span>
                            </div>
                          </td>

                          <td className="py-3 px-3 align-top">
                            <div className="font-bold text-slate-800 break-words">
                              {winner.competition_name_english}
                            </div>
                            <div className="font-telugu text-xs text-[#800000] break-words">
                              {winner.competition_name_telugu}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                                {(() => {
                                  const sec = getWinnerSectionInfo(winner);
                                  const scope = sec.hideCategoryLabel
                                    ? sec.sectionLabel
                                    : winner.category_name;
                                  return [scope, winner.class_name, `D${winner.event_day}`]
                                    .filter(Boolean)
                                    .join(" • ");
                                })()}
                              </span>
                              {winner.score ? (
                                <span className="text-[11px] font-bold text-[#800000]">
                                  Score: {winner.score}/30
                                </span>
                              ) : null}
                            </div>
                            {winner.remarks && (
                              <p className="italic text-slate-500 text-[11px] line-clamp-2 mt-0.5 break-words">
                                &quot;{winner.remarks}&quot;
                              </p>
                            )}
                          </td>

                          <td className="py-3 px-3 align-top">
                            <div className="space-y-1">
                              {getWhatsAppBadge(winner.whatsapp_status)}
                              {winner.whatsapp_sent_at && (
                                <div className="text-[10px] text-slate-400 font-mono">
                                  {new Date(winner.whatsapp_sent_at).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </div>
                              )}
                              {winner.whatsapp_error && (
                                <div className="text-[10px] text-rose-500 break-words" title={winner.whatsapp_error}>
                                  {winner.whatsapp_error}
                                </div>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-3 align-top text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              {winner.parent_phone && (
                                <>
                                  <a
                                    href={`https://wa.me/91${winner.parent_phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                                      `🚩 భారతీయ సంస్కృతి ఉత్సవ్ - 2026 🚩\nఆకొండి సింహాచలం పబ్లిక్ ట్రస్ట్, అమలాపురం\n━━━━━━━━━━━━━━━━━━━━\n🎉 అభినందనలు! CONGRATULATIONS! 🎉\n\nప్రియమైన ${winner.student_name},\nభారతీయ సంస్కృతి ఉత్సవ్ - 2026 పోటీలలో మీరు విశేష ప్రతిభ కనబరిచి విజేతగా నిలిచారు!\n\n🏆 బహుమతి / Prize: ${winner.prize_title_english} (${winner.prize_title_telugu})\n🎭 పోటీ / Event: ${winner.competition_name_english} (${winner.competition_name_telugu})\n📚 విభాగం / Category: ${winner.category_name}\n🏫 పాఠశాల / School: ${winner.institution_name}\n🎫 టోకెన్ / Token: ${winner.token_number}\n\n✨ బహుమతి ప్రదానోత్సవ కార్యక్రమం:\n📅 తేది: 21 డిసెంబర్ 2026 (సాయంత్రం 04:30 గంటలకు)\n📍 వేదిక: Open Dias, అమలాపురం\n\nవిజేతలకు ప్రశంసా పత్రం మరియు జ్ఞాపిక అందజేయబడును. సకుటుంబ సపరివార సమేతంగా విచ్చేయగలరు.\n\n— నిర్వాహక కమిటీ, ఆకొండి సింహాచలం పబ్లిక్ ట్రస్ట్\n📞 వివరాలకు సంప్రదించండి: 98854 50524`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => markWinnerWhatsAppManualSentAction(winner.id)}
                                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#25D366] hover:bg-[#128C7E] text-white shadow-2xs transition-all inline-flex items-center gap-1"
                                    title="Opens in your Desktop/Web WhatsApp so you can see the sent message in your own chat history!"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                    <span>WhatsApp</span>
                                  </a>

                                  <button
                                    onClick={() => handleSingleWhatsAppDispatch(winner)}
                                    disabled={isPending}
                                    className="px-2 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white shadow-2xs transition-all inline-flex items-center gap-1"
                                    title="Send via Fast2SMS Cloud API"
                                  >
                                    <Send className="w-3 h-3 text-amber-300" />
                                    <span>API</span>
                                  </button>
                                </>
                              )}

                              {canEditWinners && (
                                <button
                                  type="button"
                                  onClick={() => openWinnerEditor(winner)}
                                  disabled={isPending}
                                  aria-label={`Edit ${winner.student_name}`}
                                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-amber-50 text-[#800000] transition-all"
                                  title="Edit winner"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => handleRemoveWinner(winner)}
                                disabled={isPending}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600 transition-all"
                                title="Revoke Prize"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer */}
                {totalWinnerPages > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 bg-slate-50/70 text-xs text-slate-600">
                    <span>
                      Showing{" "}
                      <strong className="text-slate-900">
                        {(safeWinnerPage - 1) * WINNERS_PAGE_SIZE + 1}
                      </strong>
                      –
                      <strong className="text-slate-900">
                        {Math.min(safeWinnerPage * WINNERS_PAGE_SIZE, winners.length)}
                      </strong>{" "}
                      of <strong className="text-slate-900">{winners.length}</strong> winners
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeWinnerPage <= 1}
                        onClick={() => setWinnerPage((p) => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded-md border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <span className="px-2 font-mono font-bold text-slate-800">
                        {safeWinnerPage} / {totalWinnerPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeWinnerPage >= totalWinnerPages}
                        onClick={() => setWinnerPage((p) => Math.min(totalWinnerPages, p + 1))}
                        className="px-2.5 py-1 rounded-md border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ASSIGN WINNER FORM */}
      {activeTab === "assign" && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs max-w-3xl mx-auto">
          <div className="border-b border-slate-200 pb-4 mb-6">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-[#800000]" />
              <span>Declare Winner from Judges Evaluation Sheet</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Select the competition and category. Contestants who were verified <strong>PRESENT</strong> at the desk will appear for selection.
            </p>
          </div>

          <form onSubmit={handleDeclareWinner} className="space-y-5">
            {/* 1. Competition & Category Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  1. Competition (పోటీ)
                </label>
                <select
                  value={selectedCompId}
                  onChange={(e) => setSelectedCompId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-[#800000]"
                >
                  {competitions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.competition_code}: {c.name_english} (Day {c.event_day})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  2. Age Section / Category (విభాగం)
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-[#800000]"
                >
                  {selectedCompetition?.eligible_categories?.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 2. Searchable Contestant Selection + School Filter */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 uppercase">
                  3. Search &amp; Select Winning Contestant (విజేత)
                </label>
                <span className="text-[11px] font-semibold text-slate-500">
                  {loadingContestants
                    ? "Loading..."
                    : `${filteredContestants.length} of ${eligibleContestants.length} contestants`}
                </span>
              </div>

              {loadingContestants ? (
                <div className="py-4 text-center text-sm text-slate-400 animate-pulse">
                  Loading verified contestants...
                </div>
              ) : eligibleContestants.length === 0 ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  No registered contestants found for <strong>{selectedCompetition?.name_english}</strong> in <strong>{selectedCategory}</strong>.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {/* Search Input + School Filter Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-7 relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search by student name, team, token # (e.g. BG-12), or phone..."
                        value={contestantSearchQuery}
                        onChange={(e) => setContestantSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#800000]/25 focus:border-[#800000]"
                      />
                      {contestantSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setContestantSearchQuery("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                          title="Clear search"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="sm:col-span-5">
                      <select
                        value={assignSchoolFilter}
                        onChange={(e) => setAssignSchoolFilter(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#800000]/25 focus:border-[#800000]"
                      >
                        <option value="ALL">
                          All Schools ({assignSchoolOptions.length})
                        </option>
                        {assignSchoolOptions.map((sc) => (
                          <option key={sc.key} value={sc.key}>
                            {sc.name} ({sc.count})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Selected Contestant Pill */}
                  {selectedContestant && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-mono font-black px-2 py-0.5 rounded bg-emerald-700 text-white shrink-0">
                          {selectedContestant.token_number}
                        </span>
                        <span className="font-bold text-emerald-950 truncate">
                          {selectedContestant.team
                            ? `${selectedContestant.team.team_name} (${selectedContestant.team.team_leader_name || "Lead"})`
                            : selectedContestant.students?.[0]?.student_name}
                        </span>
                        <span className="text-emerald-800 truncate hidden sm:inline">
                          • {selectedContestant.institution_name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedRegId("")}
                        className="text-emerald-700 hover:text-emerald-950 font-bold shrink-0"
                      >
                        Change
                      </button>
                    </div>
                  )}

                  {/* Clickable Search Results Roster */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/40 max-h-64 overflow-y-auto divide-y divide-slate-200/80">
                    {filteredContestants.length === 0 ? (
                      <div className="p-5 text-center text-xs text-slate-500">
                        No contestant matches &quot;{contestantSearchQuery}&quot;
                        {assignSchoolFilter !== "ALL" ? " in the selected school" : ""}.
                      </div>
                    ) : (
                      filteredContestants.map((r) => {
                        const st = r.students?.[0];
                        const isPresent = r.attendance_status === "PRESENT";
                        const isSelected = r.id === selectedRegId;
                        const displayName = r.team
                          ? `${r.team.team_name} (Lead: ${r.team.team_leader_name || st?.student_name || "—"})`
                          : st?.student_name || "—";

                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setSelectedRegId(r.id)}
                            className={`w-full text-left px-3.5 py-2.5 transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                              isSelected
                                ? "bg-[#800000]/10 border-l-4 border-l-[#800000]"
                                : "bg-white hover:bg-amber-50/60"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`font-mono text-xs font-black px-2 py-0.5 rounded-md shrink-0 ${
                                  isSelected
                                    ? "bg-[#800000] text-amber-200"
                                    : "bg-slate-900 text-white"
                                }`}
                              >
                                {r.token_number || r.registration_code}
                              </span>
                              <div className="min-w-0">
                                <div className="font-bold text-sm text-slate-900 truncate">
                                  {displayName}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate flex items-center gap-1.5">
                                  <span>{st?.class_name || r.category_name}</span>
                                  <span>•</span>
                                  <span className="font-medium text-slate-700">{r.institution_name}</span>
                                  {st?.parent_phone && (
                                    <>
                                      <span>•</span>
                                      <span className="font-mono">{st.parent_phone}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                isPresent
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                  : "bg-slate-100 text-slate-600 border border-slate-200"
                              }`}
                            >
                              {isPresent ? "Present" : "Registered"}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Prize Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-2">
                4. Select Prize Awarded (బహుమతి)
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                {[
                  { rank: "1ST_PRIZE" as PrizeRank, label: "1st Prize", telugu: "ప్రథమ", icon: Trophy, color: "border-amber-400 bg-amber-50 text-amber-950" },
                  { rank: "2ND_PRIZE" as PrizeRank, label: "2nd Prize", telugu: "ద్వితీయ", icon: Medal, color: "border-slate-300 bg-slate-50 text-slate-900" },
                  { rank: "3RD_PRIZE" as PrizeRank, label: "3rd Prize", telugu: "తృతీయ", icon: Award, color: "border-amber-300 bg-amber-50/50 text-amber-950" },
                  { rank: "CONSOLATION" as PrizeRank, label: "Consolation", telugu: "ప్రోత్సాహక", icon: Sparkles, color: "border-emerald-300 bg-emerald-50 text-emerald-950" },
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = selectedPrize === item.rank;
                  return (
                    <button
                      key={item.rank}
                      type="button"
                      onClick={() => setSelectedPrize(item.rank)}
                      className={`p-3 rounded-xl border-2 text-center transition-all flex flex-col items-center justify-center ${
                        isSelected
                          ? "border-[#800000] bg-[#800000]/5 ring-2 ring-[#800000]/20 font-black shadow-xs"
                          : `${item.color} font-bold opacity-80 hover:opacity-100`
                      }`}
                    >
                      <Icon className={`w-5 h-5 mb-1 ${isSelected ? "text-[#800000]" : ""}`} />
                      <span className="text-xs">{item.label}</span>
                      <span className="text-[11px] font-telugu opacity-80">{item.telugu}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Score & Judge Remarks */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Total Score (Marks / 30)
                </label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  step="0.5"
                  placeholder="e.g. 28.5"
                  value={scoreInput}
                  onChange={(e) => setScoreInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#800000]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Judge Remarks & Feedback
                </label>
                <input
                  type="text"
                  placeholder="e.g. Excellent shloka pronunciation, high clarity"
                  value={judgeRemarks}
                  onChange={(e) => setJudgeRemarks(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#800000]"
                />
              </div>
            </div>

            {/* 5. Automatic WhatsApp Dispatch Option */}
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-emerald-950">
                    Dispatch WhatsApp Announcement Immediately
                  </div>
                  <div className="text-xs text-emerald-800">
                    Triggers Fast2SMS template <code>festival_winner_alert</code> to the registered phone number.
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={dispatchNow}
                onChange={(e) => setDispatchNow(e.target.checked)}
                className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
              />
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isPending || !selectedRegId}
                className="w-full py-3.5 rounded-xl font-black text-sm bg-gradient-to-r from-[#800000] to-[#5c0000] text-amber-200 shadow-md hover:brightness-110 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Trophy className="w-4 h-4 text-amber-300" />
                <span>Confirm & Record Winner</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: STAGE ANNOUNCER PRINTABLE SHEET */}
      {activeTab === "announcer" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Stage Announcer & Judge Calling Sheet
              </h2>
              <p className="text-xs text-slate-500">
                Formatted for official letterhead printing and stage anchor announcements during the award ceremony.
              </p>
            </div>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl font-bold text-xs bg-slate-900 text-white hover:bg-slate-800 flex items-center gap-2 shadow-xs"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>Print Award Sheet</span>
            </button>
          </div>

          {/* Printable Letterhead Container */}
          <div className="bg-white p-8 rounded-2xl border border-slate-300 shadow-sm print:p-0 print:border-none print:shadow-none">
            {/* Header */}
            <div className="text-center border-b-2 border-amber-600 pb-4 mb-6">
              <div className="text-sm font-bold text-amber-800 uppercase tracking-widest">
                ఆకొండి సింహాచలం పబ్లిక్ ట్రస్ట్ • అమలాపురం
              </div>
              <h1 className="text-2xl font-black font-telugu text-[#800000] mt-1">
                భారతీయ సంస్కృతి ఉత్సవ్ — 2026
              </h1>
              <div className="text-xs font-bold text-slate-700 tracking-wide mt-1">
                DECEMBER 17, 18, 19, 2026 • OFFICIAL WINNERS ANNOUNCEMENT ROSTER
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Grand Award Ceremony: 21 December 2026 • 04:30 PM • Open Dias, Amalapuram
              </div>
            </div>

            {/* Winners Grouped by Competition */}
            <div className="space-y-6">
              {competitions
                .filter((comp) => winners.some((w) => w.competition_id === comp.id))
                .map((comp) => {
                  const compWinners = winners
                    .filter((w) => w.competition_id === comp.id)
                    .sort(compareWinnersWithinCompetition);
                  return (
                    <div key={comp.id} className="border border-slate-200 rounded-xl p-4">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                        <div>
                          <span className="font-bold text-[#800000] text-sm mr-2">{comp.competition_code}:</span>
                          <span className="font-black text-slate-900">{comp.name_english}</span>
                          <span className="font-telugu text-sm text-slate-600 ml-2">({comp.name_telugu})</span>
                        </div>
                        <span className="text-xs font-semibold text-slate-500">Day {comp.event_day}</span>
                      </div>

                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                            <th className="py-2 px-3">Prize</th>
                            <th className="py-2 px-3">Token</th>
                            <th className="py-2 px-3">Contestant Name</th>
                            <th className="py-2 px-3">Class</th>
                            <th className="py-2 px-3">School / Institution</th>
                            <th className="py-2 px-3">Section / Category</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {compWinners.map((w) => {
                            const sec = getWinnerSectionInfo(w);
                            return (
                              <tr key={w.id} className="font-medium">
                                <td className="py-2 px-3 font-bold text-[#800000]">{w.prize_title_english}</td>
                                <td className="py-2 px-3 font-mono font-bold">{w.token_number}</td>
                                <td className="py-2 px-3 font-bold text-slate-900">{w.student_name}</td>
                                <td className="py-2 px-3 text-slate-600">{w.class_name || "-"}</td>
                                <td className="py-2 px-3 text-slate-600">{w.institution_name}</td>
                                <td className="py-2 px-3 text-slate-600">
                                  {sec.hideCategoryLabel ? (sec.sectionLabel || "—") : w.category_name}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-3 gap-6 pt-12 mt-8 border-t border-slate-200 text-center text-xs font-bold text-slate-700">
              <div>
                <div className="h-10 border-b border-slate-400 mb-2"></div>
                <span>Judge 1 Signature</span>
              </div>
              <div>
                <div className="h-10 border-b border-slate-400 mb-2"></div>
                <span>Judge 2 Signature</span>
              </div>
              <div>
                <div className="h-10 border-b border-slate-400 mb-2"></div>
                <span>Trust President / Convener</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <Dialog
        open={Boolean(editingWinner)}
        onOpenChange={(open) => {
          if (!open && !isPending) closeWinnerEditor();
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Winner</DialogTitle>
            <DialogDescription>
              Changes are saved directly to the existing winners list.
            </DialogDescription>
          </DialogHeader>
          {editingWinner && editForm && (
            <form onSubmit={handleSaveWinner} className="space-y-4">
              <div className="space-y-3">
                {isTeamWinner(editingWinner) ? (
                  <>
                    <label className="block text-xs font-bold text-slate-700">
                      Team Name
                      <input
                        type="text"
                        value={editForm.teamName}
                        onChange={(e) => setEditForm({ ...editForm, teamName: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20"
                      />
                    </label>
                    <label className="block text-xs font-bold text-slate-700">
                      Team Members
                      <textarea
                        value={editForm.teamMembers}
                        onChange={(e) => setEditForm({ ...editForm, teamMembers: e.target.value })}
                        rows={3}
                        placeholder="Separate member names with commas"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20"
                      />
                    </label>
                  </>
                ) : (
                  <label className="block text-xs font-bold text-slate-700">
                    Student Name
                    <input
                      type="text"
                      required
                      value={editForm.studentName}
                      onChange={(e) => setEditForm({ ...editForm, studentName: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20"
                    />
                  </label>
                )}

                <label className="block text-xs font-bold text-slate-700">
                  Prize Position
                  <select
                    value={editForm.prizeRank}
                    onChange={(e) =>
                      setEditForm({ ...editForm, prizeRank: e.target.value as PrizeRank })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20"
                  >
                    {[
                      ["1ST_PRIZE", "1st Prize"],
                      ["2ND_PRIZE", "2nd Prize"],
                      ["3RD_PRIZE", "3rd Prize"],
                      ["CONSOLATION", "Consolation"],
                    ].map(([rank, label]) => (
                      <option key={rank} value={rank}>{label}</option>
                    ))}
                    {!["1ST_PRIZE", "2ND_PRIZE", "3RD_PRIZE", "CONSOLATION"].includes(
                      editingWinner.prize_rank
                    ) && (
                      <option value={editingWinner.prize_rank}>
                        Current: {editingWinner.prize_title_english}
                      </option>
                    )}
                  </select>
                </label>

                <label className="block text-xs font-bold text-slate-700">
                  Class
                  <input
                    type="text"
                    value={editForm.className}
                    onChange={(e) => setEditForm({ ...editForm, className: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-700">
                  School / College Name
                  <input
                    type="text"
                    required
                    value={editForm.institutionName}
                    onChange={(e) => setEditForm({ ...editForm, institutionName: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20"
                  />
                </label>
              </div>
              <DialogFooter className="gap-2">
                <button
                  type="button"
                  onClick={closeWinnerEditor}
                  disabled={isPending}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-[#800000] px-4 py-2 text-sm font-bold text-white hover:bg-[#5c0000] disabled:opacity-50"
                >
                  {isPending ? "Saving..." : "Save Changes"}
                </button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
