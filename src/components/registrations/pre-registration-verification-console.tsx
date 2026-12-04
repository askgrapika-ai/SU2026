"use client";

import React, { useState, useEffect, useMemo, useTransition } from "react";
import Link from "next/link";
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  UserCheck,
  Printer,
  Building2,
  Users,
  Filter,
  Calendar,
  Award,
  FileText,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Check,
  ChevronRight,
  ArrowRight,
  Tag,
  MapPin,
  X,
} from "lucide-react";
import {
  Registration,
  AttendanceStatus,
  Competition,
} from "@/types/registration";
import {
  getRegistrationsAction,
  getCompetitionsAction,
  markRegistrationAttendanceAction,
  batchMarkSchoolAttendanceAction,
  getJudgeCallingSheetAction,
} from "@/lib/registrations/actions";
import { INITIAL_INSTITUTIONS } from "@/lib/institutions/store";

export function PreRegistrationVerificationConsole() {
  const [isPending, startTransition] = useTransition();

  // Mode: "INDIVIDUAL" (Walk-up desk) vs "BATCH_SCHOOL" (Teacher list) vs "JUDGE_SHEET" (Print Calling Sheet)
  const [activeConsoleTab, setActiveConsoleTab] = useState<"INDIVIDUAL" | "BATCH_SCHOOL" | "JUDGE_SHEET">("INDIVIDUAL");

  // Data states
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Filters for Individual mode
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDay, setSelectedDay] = useState<number | "ALL">("ALL");
  const [selectedCompetition, setSelectedCompetition] = useState<string>("ALL");
  const [selectedInstitution, setSelectedInstitution] = useState<string>("ALL");
  const [selectedAttendanceStatus, setSelectedAttendanceStatus] = useState<AttendanceStatus | "ALL">("ALL");

  // Batch Teacher Check state
  const [batchSchoolId, setBatchSchoolId] = useState<string>(INITIAL_INSTITUTIONS[0]?.id || "");
  const [batchStudentMap, setBatchStudentMap] = useState<Record<string, AttendanceStatus>>({});
  const [batchSaving, setBatchSaving] = useState(false);

  // Judge Sheet Print state
  const [judgeCompId, setJudgeCompId] = useState<string>("");
  const [judgeDay, setJudgeDay] = useState<number>(1);
  const [judgePresentOnly, setJudgePresentOnly] = useState<boolean>(true);
  const [judgeCallingData, setJudgeCallingData] = useState<{
    competition?: Competition;
    registrations: Registration[];
    venueName: string;
    scheduledTime: string;
    totalParticipants: number;
    presentCount: number;
    absentCount: number;
    unmarkedCount: number;
  } | null>(null);
  const [judgeLoading, setJudgeLoading] = useState(false);

  // Load initial data
  const loadData = async () => {
    setLoading(true);
    try {
      const [regsRes, compsRes] = await Promise.all([
        getRegistrationsAction({
          registrationType: "PRE_REGISTRATION",
          pageSize: 5000,
        }),
        getCompetitionsAction(),
      ]);

      setRegistrations(regsRes.data);
      setCompetitions(compsRes);
      if (compsRes.length > 0 && !judgeCompId) {
        setJudgeCompId(compsRes[0].id);
      }
    } catch (err) {
      console.error("Error loading pre-registrations:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Dynamic list of all participating institutions (seed + Excel imported)
  const allInstitutions = useMemo(() => {
    const map = new Map<string, { id: string; institution_name: string }>();
    for (const inst of INITIAL_INSTITUTIONS) {
      map.set(inst.id, { id: inst.id, institution_name: inst.institution_name });
    }
    for (const reg of registrations) {
      if (reg.institution_id && !map.has(reg.institution_id)) {
        map.set(reg.institution_id, {
          id: reg.institution_id,
          institution_name: reg.institution_name,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.institution_name.localeCompare(b.institution_name)
    );
  }, [registrations]);

  // Update batch student map when school changes or registrations refresh
  useEffect(() => {
    if (!batchSchoolId && allInstitutions.length > 0) {
      setBatchSchoolId(allInstitutions[0].id);
      return;
    }
    if (!batchSchoolId) return;
    const schoolRegs = registrations.filter((r) => r.institution_id === batchSchoolId);
    const initialMap: Record<string, AttendanceStatus> = {};
    schoolRegs.forEach((r) => {
      initialMap[r.id] = r.attendance_status || "NOT_ARRIVED";
    });
    setBatchStudentMap(initialMap);
  }, [batchSchoolId, registrations]);

  // Real-time KPI counts
  const stats = useMemo(() => {
    const total = registrations.length;
    const present = registrations.filter((r) => r.attendance_status === "PRESENT").length;
    const absent = registrations.filter((r) => r.attendance_status === "ABSENT").length;
    const pending = registrations.filter((r) => !r.attendance_status || r.attendance_status === "NOT_ARRIVED").length;
    return { total, present, absent, pending };
  }, [registrations]);

  // Filtered registrations for Individual desk mode
  const filteredRegistrations = useMemo(() => {
    return registrations.filter((r) => {
      // Query filter (Name, Token, School, Code, Mobile)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const studentName = r.students[0]?.student_name.toLowerCase() || "";
        const token = (r.token_number || "").toLowerCase();
        const code = r.registration_code.toLowerCase();
        const school = r.institution_name.toLowerCase();
        const phone = r.students[0]?.parent_phone || "";
        const comp = r.competition_name_english.toLowerCase();

        const matches =
          studentName.includes(q) ||
          token.includes(q) ||
          code.includes(q) ||
          school.includes(q) ||
          phone.includes(q) ||
          comp.includes(q);
        if (!matches) return false;
      }

      // Day filter
      if (selectedDay !== "ALL" && r.event_day !== selectedDay) return false;

      // Competition filter
      if (selectedCompetition !== "ALL" && r.competition_id !== selectedCompetition && r.competition_code !== selectedCompetition) {
        return false;
      }

      // Institution filter
      if (selectedInstitution !== "ALL" && r.institution_id !== selectedInstitution) {
        return false;
      }

      // Attendance status filter
      if (selectedAttendanceStatus !== "ALL") {
        const curStatus = r.attendance_status || "NOT_ARRIVED";
        if (curStatus !== selectedAttendanceStatus) return false;
      }

      return true;
    });
  }, [registrations, searchQuery, selectedDay, selectedCompetition, selectedInstitution, selectedAttendanceStatus]);

  // Handler: Single Student Attendance Toggle
  const handleMarkAttendance = async (registrationId: string, status: AttendanceStatus) => {
    startTransition(async () => {
      const res = await markRegistrationAttendanceAction(registrationId, status);
      if (res.success && res.registration) {
        // Update local state smoothly
        setRegistrations((prev) =>
          prev.map((item) => (item.id === registrationId ? res.registration! : item))
        );
        const name = res.registration.students[0]?.student_name || "Contestant";
        const label = status === "PRESENT" ? "Marked Present" : status === "ABSENT" ? "Marked Absent" : "Attendance Reset";
        setActionSuccessMessage(`✅ ${name} (${res.registration.token_number || res.registration.registration_code}) ${label}!`);
        setTimeout(() => setActionSuccessMessage(null), 4000);
      }
    });
  };

  // Handler: Batch School Attendance Save
  const handleSaveBatchSchoolAttendance = async () => {
    setBatchSaving(true);
    try {
      const updates = Object.entries(batchStudentMap).map(([regId, status]) => ({
        registrationId: regId,
        status,
      }));

      const res = await batchMarkSchoolAttendanceAction(batchSchoolId, updates);
      if (res.success) {
        // Refresh full data
        await loadData();
        const schoolName = allInstitutions.find((i) => i.id === batchSchoolId)?.institution_name || "School";
        setActionSuccessMessage(` Batch attendance for ${schoolName} confirmed successfully (${res.count} students)!`);
        setTimeout(() => setActionSuccessMessage(null), 5000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBatchSaving(false);
    }
  };

  // Batch toggle all to PRESENT or ABSENT
  const handleBatchToggleAll = (status: AttendanceStatus) => {
    const schoolRegs = registrations.filter((r) => r.institution_id === batchSchoolId);
    const newMap = { ...batchStudentMap };
    schoolRegs.forEach((r) => {
      newMap[r.id] = status;
    });
    setBatchStudentMap(newMap);
  };

  // Handler: Load Judge Calling Sheet Data
  const loadJudgeSheet = async () => {
    if (!judgeCompId) return;
    setJudgeLoading(true);
    try {
      const res = await getJudgeCallingSheetAction(judgeCompId, {
        presentOnly: judgePresentOnly,
        eventDay: judgeDay,
      });
      if (res.success) {
        setJudgeCallingData(res);
      }
    } catch (err) {
      console.error("Error loading judge sheet:", err);
    } finally {
      setJudgeLoading(false);
    }
  };

  useEffect(() => {
    if (activeConsoleTab === "JUDGE_SHEET" && judgeCompId) {
      loadJudgeSheet();
    }
  }, [activeConsoleTab, judgeCompId, judgeDay, judgePresentOnly]);

  const schoolBatchList = useMemo(() => {
    return registrations.filter((r) => r.institution_id === batchSchoolId);
  }, [registrations, batchSchoolId]);

  const schoolBatchStats = useMemo(() => {
    let p = 0;
    let a = 0;
    let u = 0;
    schoolBatchList.forEach((r) => {
      const st = batchStudentMap[r.id] || r.attendance_status || "NOT_ARRIVED";
      if (st === "PRESENT") p++;
      else if (st === "ABSENT") a++;
      else u++;
    });
    return { total: schoolBatchList.length, present: p, absent: a, pending: u };
  }, [schoolBatchList, batchStudentMap]);

  return (
    <div className="space-y-6">
      {/* SUCCESS NOTIFICATION TOAST */}
      {actionSuccessMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-emerald-900 shadow-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>{actionSuccessMessage}</span>
          </div>
          <button
            onClick={() => setActionSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-900 text-sm font-bold ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {/* TOP METRICS & STATS BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 print:hidden">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Pre-Registered</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{stats.total}</p>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-100 text-slate-600">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Verified Present</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <p className="text-2xl font-black text-emerald-700">{stats.present}</p>
              <span className="text-xs font-medium text-emerald-600">
                ({stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0}%)
              </span>
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-100 text-emerald-700">
            <UserCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-rose-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-rose-700 uppercase tracking-wider">Marked Absent</p>
            <p className="text-2xl font-black text-rose-700 mt-0.5">{stats.absent}</p>
          </div>
          <div className="p-2.5 rounded-lg bg-rose-100 text-rose-700">
            <XCircle className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider">Pending Arrival</p>
            <p className="text-2xl font-black text-amber-700 mt-0.5">{stats.pending}</p>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-100 text-amber-700">
            <Clock className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* CONSOLE NAVIGATION TABS */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3 print:hidden">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveConsoleTab("INDIVIDUAL")}
            className={`px-4 py-2.5 text-sm font-bold rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeConsoleTab === "INDIVIDUAL"
                ? "bg-[#426C5B] text-white shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <UserCheck className="h-4 w-4" />
            <span>Individual Participant Desk</span>
            <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-white/20">
              {stats.pending} Pending
            </span>
          </button>

          <button
            onClick={() => setActiveConsoleTab("BATCH_SCHOOL")}
            className={`px-4 py-2.5 text-sm font-bold rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeConsoleTab === "BATCH_SCHOOL"
                ? "bg-[#426C5B] text-white shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>School / Teacher Batch Check</span>
          </button>

          <button
            onClick={() => setActiveConsoleTab("JUDGE_SHEET")}
            className={`px-4 py-2.5 text-sm font-bold rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeConsoleTab === "JUDGE_SHEET"
                ? "bg-[#426C5B] text-white shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Printer className="h-4 w-4" />
            <span>🖨️ Judge Calling Sheet (Present Only)</span>
          </button>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-all"
          title="Refresh Registrations"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: INDIVIDUAL PARTICIPANT VERIFICATION DESK */}
      {/* ========================================================================= */}
      {activeConsoleTab === "INDIVIDUAL" && (
        <div className="space-y-4 print:hidden">
          {/* SEARCH & FILTERS BAR */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by student name, chest token (BG-01), school, phone number, or registration code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#426C5B] focus:border-[#426C5B]"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600 font-bold"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Day filter */}
              <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
                <span className="text-xs font-bold text-slate-400 uppercase mr-1">Day:</span>
                {[
                  { id: "ALL", label: "All Days" },
                  { id: 1, label: "Day 1 (17 Dec)" },
                  { id: 2, label: "Day 2 (18 Dec)" },
                  { id: 3, label: "Day 3 (19 Dec)" },
                ].map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setSelectedDay(d.id as any)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      selectedDay === d.id
                        ? "bg-[#426C5B] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Status Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
              <span className="font-bold text-slate-400 uppercase">Status:</span>
              <button
                onClick={() => setSelectedAttendanceStatus("ALL")}
                className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                  selectedAttendanceStatus === "ALL"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All ({registrations.length})
              </button>
              <button
                onClick={() => setSelectedAttendanceStatus("NOT_ARRIVED")}
                className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                  selectedAttendanceStatus === "NOT_ARRIVED"
                    ? "bg-amber-600 text-white"
                    : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                }`}
              >
                Pending Arrival ({stats.pending})
              </button>
              <button
                onClick={() => setSelectedAttendanceStatus("PRESENT")}
                className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                  selectedAttendanceStatus === "PRESENT"
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                }`}
              >
                Verified Present ({stats.present})
              </button>
              <button
                onClick={() => setSelectedAttendanceStatus("ABSENT")}
                className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                  selectedAttendanceStatus === "ABSENT"
                    ? "bg-rose-600 text-white"
                    : "bg-rose-50 text-rose-800 hover:bg-rose-100"
                }`}
              >
                Marked Absent ({stats.absent})
              </button>

              <div className="ml-auto text-xs text-slate-500 font-medium">
                Showing <strong>{filteredRegistrations.length}</strong> contestants
              </div>
            </div>
          </div>

          {/* PARTICIPANTS TABLE */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Chest Token</th>
                    <th className="py-3 px-4">Participant & Class</th>
                    <th className="py-3 px-4">School / Institution</th>
                    <th className="py-3 px-4">Competition & Venue</th>
                    <th className="py-3 px-4">Attendance Status</th>
                    <th className="py-3 px-4 text-right">Desk Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRegistrations.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        <Users className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                        <p className="font-medium text-slate-500">No pre-registrations match your search criteria.</p>
                        <p className="text-xs text-slate-400 mt-1">Try clearing filters or search by another keyword.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredRegistrations.map((reg) => {
                      const student = reg.students[0];
                      const isPresent = reg.attendance_status === "PRESENT";
                      const isAbsent = reg.attendance_status === "ABSENT";
                      const isPendingArrival = !reg.attendance_status || reg.attendance_status === "NOT_ARRIVED";

                      return (
                        <tr
                          key={reg.id}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            isPresent ? "bg-emerald-50/25" : isAbsent ? "bg-rose-50/25" : ""
                          }`}
                        >
                          {/* Chest Token & Code */}
                          <td className="py-3.5 px-4 font-mono">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-black bg-slate-900 text-white shadow-xs">
                              {reg.token_number || "NO TOKEN"}
                            </span>
                            <div className="text-[11px] text-slate-400 mt-0.5">{reg.registration_code}</div>
                          </td>

                          {/* Student Name & Class */}
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{student?.student_name || "Unknown"}</div>
                            <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <span>{student?.class_name || "Class N/A"}</span>
                              <span>•</span>
                              <span className="text-[#426C5B] font-semibold">{reg.category_name}</span>
                            </div>
                            {student?.parent_phone && (
                              <div className="text-[11px] text-slate-400 font-mono mt-0.5">📞 {student.parent_phone}</div>
                            )}
                          </td>

                          {/* School */}
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-slate-800 line-clamp-1">{reg.institution_name}</div>
                            <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                              <Building2 className="h-3 w-3" />
                              <span>Amalapuram Area</span>
                            </div>
                          </td>

                          {/* Competition & Venue */}
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">{reg.competition_name_english}</div>
                            <div className="text-xs text-slate-500 font-telugu">{reg.competition_name_telugu}</div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              <span>{reg.venue_name || "Main Venue"}</span>
                              <span>•</span>
                              <span className="font-semibold text-amber-700">{reg.scheduled_time || "Morning Slot"}</span>
                            </div>
                          </td>

                          {/* Current Status */}
                          <td className="py-3.5 px-4">
                            {isPresent ? (
                              <div>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  <Check className="h-3.5 w-3.5" />
                                  Present
                                </span>
                                {reg.verified_at && (
                                  <div className="text-[10px] text-emerald-700 mt-0.5">
                                    {new Date(reg.verified_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                  </div>
                                )}
                              </div>
                            ) : isAbsent ? (
                              <div>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                  <X className="h-3.5 w-3.5" />
                                  Absent
                                </span>
                                {reg.attendance_notes && (
                                  <div className="text-[10px] text-rose-600 mt-0.5 line-clamp-1" title={reg.attendance_notes}>
                                    {reg.attendance_notes}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                <Clock className="h-3.5 w-3.5" />
                                Pending Arrival
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              {!isPresent && (
                                <button
                                  onClick={() => handleMarkAttendance(reg.id, "PRESENT")}
                                  disabled={isPending}
                                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all flex items-center gap-1"
                                  title="Confirm participant is present at the desk"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Present
                                </button>
                              )}

                              {!isAbsent && (
                                <button
                                  onClick={() => handleMarkAttendance(reg.id, "ABSENT")}
                                  disabled={isPending}
                                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-all flex items-center gap-1"
                                  title="Mark participant as absent"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Absent
                                </button>
                              )}

                              {(isPresent || isAbsent) && (
                                <button
                                  onClick={() => handleMarkAttendance(reg.id, "NOT_ARRIVED")}
                                  disabled={isPending}
                                  className="px-2 py-1 text-[11px] font-medium text-slate-400 hover:text-slate-600 transition-all"
                                  title="Reset back to pending arrival"
                                >
                                  Reset
                                </button>
                              )}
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
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: SCHOOL / TEACHER BATCH VERIFICATION CONSOLE */}
      {/* ========================================================================= */}
      {activeConsoleTab === "BATCH_SCHOOL" && (
        <div className="space-y-5 print:hidden">
          {/* SCHOOL SELECTOR & INSTRUCTIONS */}
          <div className="bg-linear-to-r from-emerald-50 via-teal-50/40 to-white p-5 rounded-xl border border-emerald-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#426C5B] text-white">
                <Building2 className="h-3.5 w-3.5" />
                Teacher Arrival Desk
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                School-Wise Complete Student Verification
              </h3>
              <p className="text-sm text-slate-600 max-w-2xl">
                When a school teacher coordinator arrives with the complete team of students, select their school below.
                Verify contestants row-by-row, mark present/absent, and save the entire batch at once.
              </p>
            </div>

            {/* School Selector Dropdown */}
            <div className="w-full md:w-80 shrink-0">
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Select Arrived School:</label>
              <select
                value={batchSchoolId}
                onChange={(e) => setBatchSchoolId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-semibold border border-slate-300 rounded-lg bg-white shadow-xs focus:ring-2 focus:ring-[#426C5B] focus:outline-hidden"
              >
                {allInstitutions.map((inst) => {
                  const count = registrations.filter((r) => r.institution_id === inst.id).length;
                  return (
                    <option key={inst.id} value={inst.id}>
                      {inst.institution_name} ({count} Registered)
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* BATCH ACTION CONTROLS & SUMMARY */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <span>Batch Summary:</span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 font-bold text-slate-900">
                {schoolBatchStats.total} Total
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                {schoolBatchStats.present} Present
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">
                {schoolBatchStats.absent} Absent
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                {schoolBatchStats.pending} Pending
              </span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => handleBatchToggleAll("PRESENT")}
                className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition-all"
              >
                ✓ Mark All Present
              </button>
              <button
                type="button"
                onClick={() => handleBatchToggleAll("ABSENT")}
                className="px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-100 text-rose-800 hover:bg-rose-200 transition-all"
              >
                ✕ Mark All Absent
              </button>
              <button
                type="button"
                onClick={handleSaveBatchSchoolAttendance}
                disabled={batchSaving || schoolBatchList.length === 0}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-[#426C5B] hover:bg-[#345749] text-white shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                {batchSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                Confirm & Save Batch
              </button>
            </div>
          </div>

          {/* BATCH STUDENTS LIST TABLE */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 w-12 text-center">#</th>
                    <th className="py-3 px-4">Chest Token</th>
                    <th className="py-3 px-4">Student Name & Class</th>
                    <th className="py-3 px-4">Competition</th>
                    <th className="py-3 px-4">Scheduled Venue & Time</th>
                    <th className="py-3 px-4 text-center">Attendance Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schoolBatchList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        <Building2 className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                        <p className="font-semibold text-slate-600">No students registered from this institution yet.</p>
                      </td>
                    </tr>
                  ) : (
                    schoolBatchList.map((reg, idx) => {
                      const student = reg.students[0];
                      const currentStatus = batchStudentMap[reg.id] || reg.attendance_status || "NOT_ARRIVED";

                      return (
                        <tr
                          key={reg.id}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            currentStatus === "PRESENT"
                              ? "bg-emerald-50/30"
                              : currentStatus === "ABSENT"
                              ? "bg-rose-50/30"
                              : ""
                          }`}
                        >
                          <td className="py-3.5 px-4 text-center text-xs font-bold text-slate-400">{idx + 1}</td>

                          <td className="py-3.5 px-4 font-mono">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-black bg-slate-900 text-white">
                              {reg.token_number || "NO TOKEN"}
                            </span>
                            <div className="text-[11px] text-slate-400 mt-0.5">{reg.registration_code}</div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{student?.student_name}</div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {student?.class_name} • <span className="text-[#426C5B] font-semibold">{reg.category_name}</span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">{reg.competition_name_english}</div>
                            <div className="text-xs text-slate-500 font-telugu">{reg.competition_name_telugu}</div>
                          </td>

                          <td className="py-3.5 px-4 text-xs text-slate-600">
                            <div>{reg.venue_name || "Main Venue"}</div>
                            <div className="text-amber-700 font-semibold">{reg.scheduled_time || "Morning"}</div>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
                              <button
                                type="button"
                                onClick={() => setBatchStudentMap((prev) => ({ ...prev, [reg.id]: "PRESENT" }))}
                                className={`px-3 py-1 text-xs font-bold rounded-md transition-all flex items-center gap-1 ${
                                  currentStatus === "PRESENT"
                                    ? "bg-emerald-600 text-white shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                                }`}
                              >
                                <Check className="h-3.5 w-3.5" />
                                Present
                              </button>

                              <button
                                type="button"
                                onClick={() => setBatchStudentMap((prev) => ({ ...prev, [reg.id]: "ABSENT" }))}
                                className={`px-3 py-1 text-xs font-bold rounded-md transition-all flex items-center gap-1 ${
                                  currentStatus === "ABSENT"
                                    ? "bg-rose-600 text-white shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                                }`}
                              >
                                <X className="h-3.5 w-3.5" />
                                Absent
                              </button>

                              <button
                                type="button"
                                onClick={() => setBatchStudentMap((prev) => ({ ...prev, [reg.id]: "NOT_ARRIVED" }))}
                                className={`px-2 py-1 text-xs font-medium rounded-md transition-all ${
                                  currentStatus === "NOT_ARRIVED"
                                    ? "bg-white text-slate-800 font-bold shadow-2xs"
                                    : "text-slate-400 hover:text-slate-700"
                                }`}
                              >
                                Pending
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
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: JUDGE CALLING SHEET (FINAL PRESENT LIST FOR PRINTING) */}
      {/* ========================================================================= */}
      {activeConsoleTab === "JUDGE_SHEET" && (
        <div className="space-y-5">
          {/* PRINT CONTROLS (HIDDEN DURING PRINT) */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4 print:hidden">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Printer className="h-5 w-5 text-[#426C5B]" />
                  <span>Official Judge Calling Sheet Generator</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Generate print-ready evaluation sheets for judges containing strictly confirmed, verified present contestants.
                </p>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 text-sm font-bold rounded-lg bg-slate-900 hover:bg-black text-white shadow-xs transition-all flex items-center gap-2"
              >
                <Printer className="h-4 w-4" />
                <span>Print Official Sheet</span>
              </button>
            </div>

            {/* SELECTION DROPDOWNS */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Select Competition:</label>
                <select
                  value={judgeCompId}
                  onChange={(e) => setJudgeCompId(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-semibold border border-slate-200 rounded-lg bg-white"
                >
                  {competitions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.competition_code}: {c.name_english} ({c.name_telugu})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Event Day:</label>
                <select
                  value={judgeDay}
                  onChange={(e) => setJudgeDay(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-semibold border border-slate-200 rounded-lg bg-white"
                >
                  <option value={1}>Day 1 (17 Dec 2026)</option>
                  <option value={2}>Day 2 (18 Dec 2026)</option>
                  <option value={3}>Day 3 (19 Dec 2026)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Contestant Filter:</label>
                <div className="flex items-center gap-2 mt-1">
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 cursor-pointer">
                    <input
                      type="radio"
                      name="judge_filter"
                      checked={judgePresentOnly}
                      onChange={() => setJudgePresentOnly(true)}
                      className="text-emerald-600"
                    />
                    <span>Present Only ({judgeCallingData?.presentCount || 0})</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer">
                    <input
                      type="radio"
                      name="judge_filter"
                      checked={!judgePresentOnly}
                      onChange={() => setJudgePresentOnly(false)}
                      className="text-slate-600"
                    />
                    <span>All ({judgeCallingData?.totalParticipants || 0})</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* PRINTABLE OFFICIAL SHEET CONTAINER */}
          <div className="bg-white p-8 rounded-xl border border-slate-300 shadow-sm text-black print:p-0 print:border-none print:shadow-none">
            {/* OFFICIAL FESTIVAL LETTERHEAD HEADER */}
            <div className="text-center pb-5 border-b-2 border-black space-y-1">
              <p className="text-xs font-bold tracking-widest uppercase text-slate-700">
                ఆకొండి సింహాచలం పబ్లిక్ ట్రస్ట్ • అమలాపురం
              </p>
              <h1 className="text-2xl font-black tracking-wide">
                భారతీయ సంస్కృతి ఉత్సవ్ — 2026
              </h1>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Official Stage Judge Scoring & Contestant Calling Sheet
              </h2>
            </div>

            {/* EVENT METADATA STRIP */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 my-4 bg-slate-50 border border-slate-300 px-4 rounded text-xs print:bg-transparent print:border-black">
              <div>
                <span className="font-bold text-slate-500 uppercase block text-[10px]">Competition:</span>
                <span className="font-black text-sm">
                  {judgeCallingData?.competition?.name_english}
                </span>
                <span className="block font-telugu text-xs text-slate-600">
                  {judgeCallingData?.competition?.name_telugu}
                </span>
              </div>

              <div>
                <span className="font-bold text-slate-500 uppercase block text-[10px]">Venue / Stage:</span>
                <span className="font-black text-sm">{judgeCallingData?.venueName || "Main Stage"}</span>
              </div>

              <div>
                <span className="font-bold text-slate-500 uppercase block text-[10px]">Festival Day:</span>
                <span className="font-black text-sm">
                  Day {judgeDay} (17-19 Dec 2026)
                </span>
              </div>

              <div>
                <span className="font-bold text-slate-500 uppercase block text-[10px]">Verified Contestants:</span>
                <span className="font-black text-sm text-emerald-800 print:text-black">
                  {judgeCallingData?.registrations.length || 0} Reported Present
                </span>
              </div>
            </div>

            {/* CALLING SHEET TABLE */}
            <table className="w-full text-left text-xs border-collapse border border-black mt-2">
              <thead>
                <tr className="bg-slate-200 text-black font-black uppercase text-[11px] border-b border-black">
                  <th className="border border-black py-2 px-2 text-center w-10">Sl.</th>
                  <th className="border border-black py-2 px-3 w-20 text-center">Chest Token</th>
                  <th className="border border-black py-2 px-3">Contestant Name</th>
                  <th className="border border-black py-2 px-3">School / Institution</th>
                  <th className="border border-black py-2 px-2 w-16 text-center">Class</th>
                  <th className="border border-black py-2 px-2 w-16 text-center">Criterion 1 (10)</th>
                  <th className="border border-black py-2 px-2 w-16 text-center">Criterion 2 (10)</th>
                  <th className="border border-black py-2 px-2 w-16 text-center">Criterion 3 (10)</th>
                  <th className="border border-black py-2 px-2 w-16 text-center font-black">Total (30)</th>
                  <th className="border border-black py-2 px-3 w-28">Judge Remarks</th>
                </tr>
              </thead>
              <tbody>
                {!judgeCallingData || judgeCallingData.registrations.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="border border-black py-8 text-center text-slate-500 font-medium">
                      No present contestants verified for this competition yet.
                    </td>
                  </tr>
                ) : (
                  judgeCallingData.registrations.map((reg, idx) => {
                    const student = reg.students[0];
                    return (
                      <tr key={reg.id} className="border-b border-black h-11">
                        <td className="border border-black py-1 px-2 text-center font-bold">{idx + 1}</td>
                        <td className="border border-black py-1 px-2 text-center font-black font-mono text-sm">
                          {reg.token_number || "-"}
                        </td>
                        <td className="border border-black py-1 px-3 font-bold text-sm">
                          {student?.student_name}
                        </td>
                        <td className="border border-black py-1 px-3 text-[11px]">
                          {reg.institution_name}
                        </td>
                        <td className="border border-black py-1 px-2 text-center">
                          {student?.class_name || "N/A"}
                        </td>
                        <td className="border border-black py-1 px-2 text-center"></td>
                        <td className="border border-black py-1 px-2 text-center"></td>
                        <td className="border border-black py-1 px-2 text-center"></td>
                        <td className="border border-black py-1 px-2 text-center font-bold"></td>
                        <td className="border border-black py-1 px-3 text-[10px]"></td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {/* OFFICIAL SIGNATURE BLOCK */}
            <div className="grid grid-cols-3 gap-6 pt-16 mt-8 text-center text-xs font-bold border-t border-dashed border-slate-400 print:pt-14">
              <div>
                <div className="border-t border-black pt-1 w-3/4 mx-auto">Judge 1 Signature</div>
                <div className="text-[10px] text-slate-500 font-normal">Name: ______________________</div>
              </div>

              <div>
                <div className="border-t border-black pt-1 w-3/4 mx-auto">Judge 2 Signature</div>
                <div className="text-[10px] text-slate-500 font-normal">Name: ______________________</div>
              </div>

              <div>
                <div className="border-t border-black pt-1 w-3/4 mx-auto">Stage Incharge Signature</div>
                <div className="text-[10px] text-slate-500 font-normal">Name: ______________________</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
