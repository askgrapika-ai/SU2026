"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Search,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Calendar,
  X,
  Plus,
  RefreshCw,
  Trophy,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { Competition, Registration, RegistrationType } from "@/types/registration";
import { Student } from "@/types/student";
import {
  getCompetitionsAction,
  createIndividualRegistrationAction,
  checkDuplicateRegistrationAction,
} from "@/lib/registrations/actions";
import { checkRegistrationAllowedAction } from "@/lib/cutoffs/actions";
import { CutoffCheckResult } from "@/types/cutoff";
import { getStudentsAction } from "@/lib/students/actions";
import { INITIAL_INSTITUTIONS } from "@/lib/institutions/store";

export default function IndividualRegistrationPage() {
  const router = useRouter();

  // Section A: Registration Info
  const [registrationType, setRegistrationType] = useState<RegistrationType>("PRE_REGISTRATION");
  const [eventDay, setEventDay] = useState<number>(1);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string>("");
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [cutoffCheck, setCutoffCheck] = useState<CutoffCheckResult | null>(null);

  // Section B: Student Selection
  const [studentSearchQuery, setStudentSearchQuery] = useState("");
  const [studentSearchResults, setStudentSearchResults] = useState<Student[]>([]);
  const [searchingStudents, setSearchingStudents] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Duplicate Check
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [duplicateRegistrationCode, setDuplicateRegistrationCode] = useState<string | null>(null);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successRegistration, setSuccessRegistration] = useState<Registration | null>(null);

  // Load competitions
  useEffect(() => {
    async function loadComps() {
      const comps = await getCompetitionsAction();
      setCompetitions(comps);
      if (comps.length > 0) {
        setSelectedCompetitionId(comps[0].id);
      }
    }
    loadComps();
  }, []);

  const activeCompetition = useMemo(() => {
    return competitions.find((c) => c.id === selectedCompetitionId);
  }, [competitions, selectedCompetitionId]);

  // When competition changes, update event day to default for that competition
  useEffect(() => {
    if (activeCompetition) {
      setEventDay(activeCompetition.event_day);
      checkRegistrationAllowedAction(activeCompetition.id).then(setCutoffCheck);
    } else {
      setCutoffCheck(null);
    }
  }, [activeCompetition]);

  // Search Students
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

  // Eligibility Validation
  const isEligible = useMemo(() => {
    if (!selectedStudent || !activeCompetition) return false;
    return activeCompetition.eligible_categories.includes(selectedStudent.category_name);
  }, [selectedStudent, activeCompetition]);

  // Real-time Duplicate Check
  useEffect(() => {
    async function runCheck() {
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
          `Duplicate registration detected: "${selectedStudent.student_name}" from ${selectedStudent.institution_name} is already registered for ${activeCompetition.name_english} under registration code ${dup.matchedRegistration.registration_code}.`
        );
        setDuplicateRegistrationCode(dup.matchedRegistration.registration_code);
      } else {
        setDuplicateWarning(null);
        setDuplicateRegistrationCode(null);
      }
    }

    runCheck();
  }, [selectedStudent, activeCompetition]);

  // Handle Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !activeCompetition) {
      setErrorMessage("Please select a student and competition.");
      return;
    }
    if (!isEligible) {
      setErrorMessage("Selected student's category is not eligible for this competition.");
      return;
    }
    if (duplicateWarning) {
      setErrorMessage("Duplicate registration detected. This student is already registered for this competition.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await createIndividualRegistrationAction({
        registrationType,
        eventDay,
        competitionId: activeCompetition.id,
        institutionId: selectedStudent.institution_id,
        branchId: selectedStudent.branch_id,
        studentId: selectedStudent.id,
      });

      if (res.success && res.registration) {
        setSuccessRegistration(res.registration);
      } else {
        setErrorMessage(res.error || "Failed to create registration.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#829B91]/15 text-[#829B91] flex items-center justify-center font-bold">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Individual Registration
            </h1>
            <p className="text-sm text-slate-500">
              Register an individual student participant for cultural competitions.
            </p>
          </div>
        </div>

        <Link
          href="/registrations"
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50"
        >
          Cancel & Back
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
                  Individual Registration Confirmed
                </span>
                <h2 className="text-2xl font-black font-mono text-emerald-900">
                  {successRegistration.registration_code}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/registrations/${successRegistration.id}`}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs"
              >
                View Registration Dossier
              </Link>
              <button
                onClick={() => {
                  setSuccessRegistration(null);
                  setSelectedStudent(null);
                  setStudentSearchQuery("");
                }}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800"
              >
                Register Another Student
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-emerald-200 text-xs">
            <div>
              <span className="text-emerald-700 font-semibold block">Student:</span>
              <strong className="text-slate-900 text-sm">
                {successRegistration.students[0]?.student_name}
              </strong>
            </div>
            <div>
              <span className="text-emerald-700 font-semibold block">Competition:</span>
              <strong className="text-slate-900">
                {successRegistration.competition_name_english}
              </strong>
            </div>
            <div>
              <span className="text-emerald-700 font-semibold block">Category & Day:</span>
              <span className="text-slate-800">
                {successRegistration.category_name} • Day {successRegistration.event_day}
              </span>
            </div>
            <div>
              <span className="text-emerald-700 font-semibold block">Institution:</span>
              <span className="text-slate-800">{successRegistration.institution_name}</span>
            </div>
          </div>
        </div>
      )}

      {/* FORM */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION A: REGISTRATION INFORMATION */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-[#829B91]">
            <Calendar className="h-5 w-5" />
            <h2 className="text-base font-bold text-slate-900">
              Section A: Registration Information
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Registration Type */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Registration Method:
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRegistrationType("PRE_REGISTRATION")}
                  className={`p-2.5 rounded-lg border text-xs font-bold transition-all ${
                    registrationType === "PRE_REGISTRATION"
                      ? "border-[#829B91] bg-[#829B91]/10 text-[#829B91]"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Pre-Registration
                </button>
                <button
                  type="button"
                  onClick={() => setRegistrationType("SPOT_REGISTRATION")}
                  className={`p-2.5 rounded-lg border text-xs font-bold transition-all ${
                    registrationType === "SPOT_REGISTRATION"
                      ? "border-amber-600 bg-amber-50 text-amber-800"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Spot Registration
                </button>
              </div>
            </div>

            {/* Event Day */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Event Day:
              </label>
              <select
                value={eventDay}
                onChange={(e) => setEventDay(Number(e.target.value))}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-hidden focus:border-[#829B91]"
              >
                <option value="1">Day 1 — 17 Dec 2026 (Thursday)</option>
                <option value="2">Day 2 — 18 Dec 2026 (Friday)</option>
                <option value="3">Day 3 — 19 Dec 2026 (Saturday)</option>
              </select>
            </div>

            {/* Competition */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Competition (Individual):
              </label>
              <select
                value={selectedCompetitionId}
                onChange={(e) => setSelectedCompetitionId(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-hidden focus:border-[#829B91]"
              >
                {competitions
                  .filter((c) => c.participation_format !== "GROUP")
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.competition_code}: {c.name_english} ({c.name_telugu})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {activeCompetition && (
            <div className="space-y-2">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-700">Eligible Categories:</span>
                {activeCompetition.eligible_categories.map((c) => (
                  <span key={c} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                    {c}
                  </span>
                ))}
                <span className="text-slate-400">•</span>
                <span>Scheduled Day: <strong>Day {activeCompetition.event_day}</strong></span>
              </div>

              {/* Phase 9 Cutoff Alert Banner */}
              {cutoffCheck && (
                <div
                  className={`p-3 rounded-lg border text-xs flex items-center justify-between gap-3 ${
                    cutoffCheck.is_allowed
                      ? "bg-[#E8F0EB] border-[#829B91]/30 text-[#2D5A43]"
                      : "bg-rose-50 border-rose-200 text-rose-800"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {cutoffCheck.is_allowed ? (
                      <CheckCircle2 className="w-4 h-4 text-[#2D5A43] shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span>
                      <strong>Registration Status:</strong>{" "}
                      {cutoffCheck.is_allowed
                        ? `OPEN (${cutoffCheck.effective_cutoff_formatted ? `Cutoff: ${cutoffCheck.effective_cutoff_formatted}` : "Accepting submissions"})`
                        : cutoffCheck.reason}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/70 border border-current font-bold">
                    {cutoffCheck.status.replace(/_/g, " ")}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* SECTION B: STUDENT SELECTION */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 text-[#829B91]">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5" />
              <h2 className="text-base font-bold text-slate-900">
                Section B: Student Selection
              </h2>
            </div>
            <Link
              href="/students/add"
              target="_blank"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#829B91] hover:underline"
            >
              <Plus className="h-3 w-3" />
              Add new student master record
            </Link>
          </div>

          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Type student name, Student ID (STU-2026-XXXXX), school name or parent phone..."
              value={studentSearchQuery}
              onChange={(e) => setStudentSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#829B91]/30 focus:border-[#829B91]"
            />
            {searchingStudents && (
              <RefreshCw className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#829B91] animate-spin" />
            )}
          </div>

          {/* Search Results Dropdown */}
          {studentSearchResults.length > 0 && !selectedStudent && (
            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white shadow-md max-h-56 overflow-y-auto">
              {studentSearchResults.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setSelectedStudent(st);
                    setStudentSearchQuery("");
                    setStudentSearchResults([]);
                  }}
                  className="w-full p-3 text-left hover:bg-[#829B91]/10 transition-colors flex items-center justify-between gap-3"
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
                    <span className="text-[11px] font-bold text-[#829B91]">Select Participant →</span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Selected Student Card */}
          {selectedStudent && (
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedStudent.student_name}
                  </h3>
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">
                    {selectedStudent.student_code}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  <strong>{selectedStudent.institution_name}</strong>
                  {selectedStudent.branch_name && ` (${selectedStudent.branch_name})`} •{" "}
                  Class: <strong>{selectedStudent.class_name}</strong> • Category:{" "}
                  <strong>{selectedStudent.category_name}</strong>
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Parent: {selectedStudent.parent_guardian_name || "Parent"} ({selectedStudent.parent_phone})
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 border border-slate-200 bg-white px-3 py-1.5 rounded-md"
              >
                Change Student
              </button>
            </div>
          )}
        </div>

        {/* SECTION C: ELIGIBILITY & DUPLICATE VALIDATION */}
        {selectedStudent && activeCompetition && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-[#829B91]">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="text-base font-bold text-slate-900">
                Section C: Eligibility & Duplicate Validation
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Eligibility Check Box */}
              <div
                className={`p-4 rounded-xl border ${
                  isEligible
                    ? "border-emerald-300 bg-emerald-50/60 text-emerald-900"
                    : "border-rose-300 bg-rose-50/60 text-rose-900"
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm mb-1">
                  {isEligible ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Category Eligible
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                      Ineligible Category
                    </>
                  )}
                </div>
                <p className="text-xs">
                  Student Category: <strong>{selectedStudent.category_name}</strong>.{" "}
                  {isEligible
                    ? `Eligible for competition ${activeCompetition.name_english}.`
                    : `This competition is restricted to: ${activeCompetition.eligible_categories.join(", ")}.`}
                </p>
              </div>

              {/* Duplicate Check Box */}
              <div
                className={`p-4 rounded-xl border ${
                  duplicateWarning
                    ? "border-rose-300 bg-rose-50/60 text-rose-900"
                    : "border-emerald-300 bg-emerald-50/60 text-emerald-900"
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm mb-1">
                  {duplicateWarning ? (
                    <>
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                      Duplicate Registration Alert
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Duplicate Check Passed
                    </>
                  )}
                </div>
                <p className="text-xs">
                  {duplicateWarning ? (
                    <>
                      {duplicateWarning}{" "}
                      <Link
                        href={`/registrations/${duplicateRegistrationCode}`}
                        target="_blank"
                        className="font-bold underline block mt-1"
                      >
                        Inspect Existing Registration →
                      </Link>
                    </>
                  ) : (
                    "No conflicting registrations found for this student in this competition. Ready to proceed."
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* SECTION D: CONFIRMATION & SUBMIT */}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-xs text-rose-800 rounded-lg">
            {errorMessage}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Ready to Submit Registration</h3>
            <p className="text-xs text-slate-500">
              Unique Registration ID (`REG-2026-XXXXX`) will be generated. The student master profile is permanently preserved.
            </p>
          </div>

          <button
            type="submit"
            disabled={
              !selectedStudent ||
              !activeCompetition ||
              !isEligible ||
              Boolean(duplicateWarning) ||
              Boolean(cutoffCheck && !cutoffCheck.is_allowed) ||
              isSubmitting
            }
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-white bg-[#829B91] hover:bg-[#6e837b] disabled:opacity-40 disabled:cursor-not-allowed shadow-md transition-all shrink-0"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Registering...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Submit Individual Registration
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
