"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Zap,
  Search,
  CheckCircle2,
  AlertTriangle,
  User,
  Users,
  Building2,
  Calendar,
  X,
  Printer,
  ArrowRight,
  Plus,
  RefreshCw,
  Trophy,
} from "lucide-react";
import { Competition, Registration } from "@/types/registration";
import { Student } from "@/types/student";
import {
  getCompetitionsAction,
  createIndividualRegistrationAction,
  createGroupRegistrationAction,
  checkDuplicateRegistrationAction,
} from "@/lib/registrations/actions";
import { getStudentsAction } from "@/lib/students/actions";

export default function SpotRegistrationDeskPage() {
  // Step 1: Event Day selection (default Day 1)
  const [eventDay, setEventDay] = useState<number>(1);

  // Step 2: Competitions
  const [allCompetitions, setAllCompetitions] = useState<Competition[]>([]);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string>("");

  // Step 3: Student Search & Selection
  const [studentSearchQuery, setStudentSearchQuery] = useState("");
  const [studentSearchResults, setStudentSearchResults] = useState<Student[]>([]);
  const [searchingStudents, setSearchingStudents] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Format selection
  const [participationFormat, setParticipationFormat] = useState<"INDIVIDUAL" | "GROUP">("INDIVIDUAL");

  // Group Details (if group)
  const [teamName, setTeamName] = useState("");
  const [additionalMembers, setAdditionalMembers] = useState<Student[]>([]);

  // Duplicate Check & Validation
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [duplicateRegistrationCode, setDuplicateRegistrationCode] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  // Success State
  const [successRegistration, setSuccessRegistration] = useState<Registration | null>(null);

  // Load competitions
  useEffect(() => {
    async function loadComps() {
      const comps = await getCompetitionsAction();
      setAllCompetitions(comps);
      // Auto select first competition for current day
      const dayComps = comps.filter((c) => c.event_day === eventDay);
      if (dayComps.length > 0) {
        setSelectedCompetitionId(dayComps[0].id);
      }
    }
    loadComps();
  }, []);

  // Update selected competition when event day changes
  useEffect(() => {
    const dayComps = allCompetitions.filter((c) => c.event_day === eventDay);
    if (dayComps.length > 0 && !dayComps.some((c) => c.id === selectedCompetitionId)) {
      setSelectedCompetitionId(dayComps[0].id);
    }
  }, [eventDay, allCompetitions]);

  const activeCompetition = useMemo(() => {
    return allCompetitions.find((c) => c.id === selectedCompetitionId);
  }, [allCompetitions, selectedCompetitionId]);

  // Adjust participation format if competition only allows one format
  useEffect(() => {
    if (activeCompetition) {
      if (activeCompetition.participation_format === "GROUP") {
        setParticipationFormat("GROUP");
      } else if (activeCompetition.participation_format === "INDIVIDUAL") {
        setParticipationFormat("INDIVIDUAL");
      }
    }
  }, [activeCompetition]);

  // Search Students debounce
  useEffect(() => {
    if (!studentSearchQuery || studentSearchQuery.trim().length < 2) {
      setStudentSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearchingStudents(true);
      try {
        const res = await getStudentsAction({
          query: studentSearchQuery.trim(),
          page: 1,
          limit: 6,
        });
        setStudentSearchResults(res.students);
      } catch (err) {
        console.error("Student search error", err);
      } finally {
        setSearchingStudents(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [studentSearchQuery]);

  // Check Eligibility
  const isStudentEligible = useMemo(() => {
    if (!selectedStudent || !activeCompetition) return false;
    return activeCompetition.eligible_categories.includes(selectedStudent.category_name);
  }, [selectedStudent, activeCompetition]);

  // Check Duplicate Registration on student selection
  useEffect(() => {
    async function runDupCheck() {
      if (!selectedStudent || !activeCompetition) {
        setDuplicateWarning(null);
        setDuplicateRegistrationCode(null);
        return;
      }

      const dup = await checkDuplicateRegistrationAction({
        studentName: selectedStudent.student_name,
        institutionId: selectedStudent.institution_id,
        className: selectedStudent.class_name,
        competitionId: activeCompetition.id,
        studentId: selectedStudent.id,
      });

      if (dup.isDuplicate && dup.matchedRegistration) {
        setDuplicateWarning(
          `Student "${selectedStudent.student_name}" is already registered for this competition under ${dup.matchedRegistration.registration_code}.`
        );
        setDuplicateRegistrationCode(dup.matchedRegistration.registration_code);
      } else {
        setDuplicateWarning(null);
        setDuplicateRegistrationCode(null);
      }
    }

    runDupCheck();
  }, [selectedStudent, activeCompetition]);

  // Submit Spot Registration
  const handleSubmitSpotRegistration = async () => {
    if (!selectedStudent || !activeCompetition) return;
    if (!isStudentEligible) {
      setSubmissionError("Student category is not eligible for this competition.");
      return;
    }
    if (duplicateWarning) {
      setSubmissionError("Cannot register: Duplicate registration detected for this competition.");
      return;
    }

    setIsSubmitting(true);
    setSubmissionError(null);

    try {
      if (participationFormat === "INDIVIDUAL") {
        const res = await createIndividualRegistrationAction({
          registrationType: "SPOT_REGISTRATION",
          eventDay,
          competitionId: activeCompetition.id,
          institutionId: selectedStudent.institution_id,
          branchId: selectedStudent.branch_id,
          studentId: selectedStudent.id,
        });

        if (res.success && res.registration) {
          setSuccessRegistration(res.registration);
        } else {
          setSubmissionError(res.error || "Failed to create spot registration.");
        }
      } else {
        // Group / Team Spot Registration
        if (!teamName.trim()) {
          setSubmissionError("Please provide a Team Name for group registration.");
          setIsSubmitting(false);
          return;
        }

        const memberIds = [selectedStudent.id, ...additionalMembers.map((m) => m.id)];
        const res = await createGroupRegistrationAction({
          registrationType: "SPOT_REGISTRATION",
          eventDay,
          competitionId: activeCompetition.id,
          institutionId: selectedStudent.institution_id,
          branchId: selectedStudent.branch_id,
          teamName: teamName.trim(),
          teamLeaderStudentId: selectedStudent.id,
          memberStudentIds: memberIds,
        });

        if (res.success && res.registration) {
          setSuccessRegistration(res.registration);
        } else {
          setSubmissionError(res.error || "Failed to create group spot registration.");
        }
      }
    } catch (e: any) {
      setSubmissionError(e.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset for next spot registration
  const handleResetForNext = () => {
    setSelectedStudent(null);
    setStudentSearchQuery("");
    setStudentSearchResults([]);
    setAdditionalMembers([]);
    setTeamName("");
    setDuplicateWarning(null);
    setDuplicateRegistrationCode(null);
    setSubmissionError(null);
    setSuccessRegistration(null);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-linear-to-r from-amber-600 to-amber-700 text-white p-6 rounded-2xl shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-white/20 text-white mb-2">
            <Zap className="h-3.5 w-3.5 fill-current" />
            Fast Spot Registration Desk — Event Days
          </div>
          <h1 className="text-2xl font-black tracking-tight">Spot Registration Counter</h1>
          <p className="text-sm text-amber-100 max-w-xl mt-1">
            Rapid single-click spot registrations. Search existing students by ID or name, verify category eligibility, and instantly issue atomic Registration IDs.
          </p>
        </div>

        <Link
          href="/registrations"
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all shrink-0"
        >
          View All Registrations
        </Link>
      </div>

      {/* SUCCESS CONFIRMATION MODAL */}
      {successRegistration && (
        <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-6 shadow-lg animate-in zoom-in-95 duration-200 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-md">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div>
                <span className="text-xs font-bold tracking-widest uppercase text-emerald-700 block">
                  Spot Registration Issued Successfully!
                </span>
                <h2 className="text-2xl font-black font-mono text-emerald-900">
                  {successRegistration.registration_code}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800 shadow-xs"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Entry Slip
              </button>
              <button
                onClick={handleResetForNext}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs"
              >
                Next Student
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-emerald-200 text-xs">
            <div>
              <span className="text-emerald-700 font-semibold block">Participant:</span>
              <strong className="text-slate-900 text-sm">
                {successRegistration.team
                  ? successRegistration.team.team_name
                  : successRegistration.students[0]?.student_name}
              </strong>
            </div>
            <div>
              <span className="text-emerald-700 font-semibold block">Competition:</span>
              <strong className="text-slate-900">
                {successRegistration.competition_name_english} ({successRegistration.competition_code})
              </strong>
            </div>
            <div>
              <span className="text-emerald-700 font-semibold block">Institution:</span>
              <span className="text-slate-800">{successRegistration.institution_name}</span>
            </div>
            <div>
              <span className="text-emerald-700 font-semibold block">Category & Day:</span>
              <span className="text-slate-800">
                {successRegistration.category_name} • Day {successRegistration.event_day}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* DESK WORKFLOW FORM */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
        {/* STEP 1: EVENT DAY SELECTOR */}
        <div>
          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
            Step 1: Select Festival Event Day
          </label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { day: 1, label: "Day 1", date: "17 Dec 2026 (Thursday)" },
              { day: 2, label: "Day 2", date: "18 Dec 2026 (Friday)" },
              { day: 3, label: "Day 3", date: "19 Dec 2026 (Saturday)" },
            ].map((d) => (
              <button
                key={d.day}
                type="button"
                onClick={() => setEventDay(d.day)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  eventDay === d.day
                    ? "border-amber-600 bg-amber-50/80 ring-2 ring-amber-600/20"
                    : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`text-sm font-bold ${
                      eventDay === d.day ? "text-amber-800" : "text-slate-800"
                    }`}
                  >
                    {d.label}
                  </span>
                  {eventDay === d.day && (
                    <span className="h-2 w-2 rounded-full bg-amber-600" />
                  )}
                </div>
                <span className="text-xs text-slate-500 block">{d.date}</span>
              </button>
            ))}
          </div>
        </div>

        {/* STEP 2: COMPETITION PICKER */}
        <div>
          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
            Step 2: Select Competition (Day {eventDay})
          </label>
          <select
            value={selectedCompetitionId}
            onChange={(e) => setSelectedCompetitionId(e.target.value)}
            className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-semibold focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
          >
            {allCompetitions
              .filter((c) => c.event_day === eventDay)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.competition_code}: {c.name_english} ({c.name_telugu}) — [
                  {c.participation_format}]
                </option>
              ))}
          </select>

          {activeCompetition && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">Eligible Categories:</span>
              {activeCompetition.eligible_categories.map((cat) => (
                <span
                  key={cat}
                  className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium"
                >
                  {cat}
                </span>
              ))}
              <span className="text-slate-400">•</span>
              <span className="font-semibold text-slate-700">Format:</span>
              <span className="font-mono text-amber-700 font-bold">
                {activeCompetition.participation_format}
              </span>
            </div>
          )}
        </div>

        {/* STEP 3: STUDENT SEARCH & SELECTION */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Step 3: Search Existing Student Master Record
            </label>
            <Link
              href="/students/add"
              target="_blank"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#829B91] hover:underline"
            >
              <Plus className="h-3 w-3" />
              Not found? Add student to master catalog
            </Link>
          </div>

          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Student ID (STU-2026-XXXXX), Student Name, Parent Phone, or School..."
              value={studentSearchQuery}
              onChange={(e) => setStudentSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
            />
            {searchingStudents && (
              <RefreshCw className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-amber-600 animate-spin" />
            )}
          </div>

          {/* Search Results Dropdown */}
          {studentSearchResults.length > 0 && !selectedStudent && (
            <div className="mt-2 border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white shadow-lg max-h-60 overflow-y-auto">
              {studentSearchResults.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setSelectedStudent(st);
                    setStudentSearchQuery("");
                    setStudentSearchResults([]);
                  }}
                  className="w-full p-3 text-left hover:bg-amber-50/70 transition-colors flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-sm font-bold text-slate-900">
                        {st.student_name}
                      </strong>
                      <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                        {st.student_code}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {st.institution_name} • {st.class_name} ({st.category_name})
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs text-slate-400 font-mono block">
                      {st.parent_phone}
                    </span>
                    <span className="text-[11px] font-bold text-amber-600">Select →</span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* SELECTED STUDENT DOSSIER CARD */}
          {selectedStudent && (
            <div className="mt-4 p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold shrink-0">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-base font-bold text-slate-900">
                      {selectedStudent.student_name}
                    </h4>
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">
                      {selectedStudent.student_code}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {selectedStudent.institution_name}{" "}
                    {selectedStudent.branch_name && `(${selectedStudent.branch_name})`} •{" "}
                    <strong>{selectedStudent.class_name}</strong>
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                    <span>Category: <strong>{selectedStudent.category_name}</strong></span>
                    <span>•</span>
                    <span>Parent: {selectedStudent.parent_phone}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Eligibility Pill */}
                {isStudentEligible ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Eligible for {activeCompetition?.name_english}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Category Ineligible ({selectedStudent.category_name})
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedStudent(null)}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-600 border border-slate-200 bg-white px-2.5 py-1 rounded-md"
                >
                  Change
                </button>
              </div>
            </div>
          )}
        </div>

        {/* DUPLICATE WARNING ALERT */}
        {duplicateWarning && (
          <div className="p-4 rounded-xl border border-rose-300 bg-rose-50 text-rose-900 text-sm space-y-2 animate-in fade-in">
            <div className="flex items-center gap-2 font-bold text-rose-800">
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
              Duplicate Registration Detected!
            </div>
            <p className="text-xs text-rose-700">{duplicateWarning}</p>
            {duplicateRegistrationCode && (
              <div className="pt-1">
                <Link
                  href={`/registrations/${duplicateRegistrationCode}`}
                  target="_blank"
                  className="text-xs font-bold text-rose-800 underline hover:text-rose-950"
                >
                  Inspect Existing Registration ({duplicateRegistrationCode}) →
                </Link>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: GROUP / SQUAD EXTRA FIELDS (IF GROUP) */}
        {activeCompetition?.participation_format === "GROUP" && selectedStudent && (
          <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/50 space-y-4">
            <div className="flex items-center gap-2 text-indigo-900 font-bold text-sm">
              <Users className="h-4 w-4 text-indigo-700" />
              Team Squad Configuration
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Team Name (Required):
              </label>
              <input
                type="text"
                placeholder="e.g. Timpany Cultural Troupe, Sri Krishna Brundam..."
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full p-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <p className="text-xs text-slate-500">
              Team Leader: <strong>{selectedStudent.student_name}</strong> ({selectedStudent.student_code}). Additional members can be added below or modified anytime before registration cutoff.
            </p>
          </div>
        )}

        {/* SUBMISSION ERROR */}
        {submissionError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {submissionError}
          </div>
        )}

        {/* SUBMISSION BUTTON */}
        <div className="pt-4 border-t flex items-center justify-between">
          <p className="text-xs text-slate-500">
            * Spot registrations are finalized immediately with atomic sequence number.
          </p>
          <button
            type="button"
            disabled={
              !selectedStudent ||
              !activeCompetition ||
              !isStudentEligible ||
              Boolean(duplicateWarning) ||
              isSubmitting
            }
            onClick={handleSubmitSpotRegistration}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-md transition-all"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Issuing Registration...
              </>
            ) : (
              <>
                <Zap className="h-4 w-4 fill-current" />
                Confirm & Issue Spot Registration
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
