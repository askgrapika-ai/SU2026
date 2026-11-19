"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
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
  ArrowRight,
  Plus,
  RefreshCw,
  Trophy,
  Pin,
  MapPin,
  Clock,
  Sparkles,
} from "lucide-react";
import { Competition, Registration } from "@/types/registration";
import { Student, ClassGrade } from "@/types/student";
import { Institution, InstitutionBranch } from "@/types/institution";
import {
  getCompetitionsAction,
  createIndividualRegistrationAction,
  createGroupRegistrationAction,
  checkDuplicateRegistrationAction,
} from "@/lib/registrations/actions";
import {
  getStudentsAction,
  getClassesAction,
  createStudentAction,
} from "@/lib/students/actions";
import { getInstitutionsAction } from "@/lib/institutions/actions";
import { DEFAULT_FESTIVAL_VENUE, DEFAULT_FESTIVAL_TIME } from "@/lib/constants";

export default function SpotRegistrationDeskPage() {
  // Format Selection (Individual vs Group)
  const [participationFormat, setParticipationFormat] = useState<"INDIVIDUAL" | "GROUP">("INDIVIDUAL");

  // Reference Data
  const [allCompetitions, setAllCompetitions] = useState<Competition[]>([]);
  const [allClasses, setAllClasses] = useState<ClassGrade[]>([]);
  const [allInstitutions, setAllInstitutions] = useState<Institution[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Selected Competition
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string>("");

  // Pinned School (The 30+ Students feature)
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string>("");
  const [isOtherInstitution, setIsOtherInstitution] = useState(false);
  const [customInstitutionName, setCustomInstitutionName] = useState("");
  const [customBranchName, setCustomBranchName] = useState("");
  const [isSchoolPinned, setIsSchoolPinned] = useState(true);

  // Participant Form
  const [studentName, setStudentName] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactRelation, setContactRelation] = useState("Father");

  // Group Details (if Group format)
  const [teamName, setTeamName] = useState("");
  const [groupMembers, setGroupMembers] = useState<Array<{ name: string; classId: string; phone: string }>>([]);
  const [newMemberName, setNewMemberName] = useState("");

  // Auto-search existing students in the festival
  const [existingStudentSearch, setExistingStudentSearch] = useState("");
  const [searchResults, setSearchResults] = useState<Student[]>([]);
  const [searchingExisting, setSearchingExisting] = useState(false);
  const [selectedMasterStudent, setSelectedMasterStudent] = useState<Student | null>(null);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // Success State (Clean card popup)
  const [successDetails, setSuccessDetails] = useState<{
    tokenNumber: string;
    studentName: string;
    competitionName: string;
    schoolName: string;
    className: string;
    venue: string;
    time: string;
  } | null>(null);

  const studentNameInputRef = useRef<HTMLInputElement>(null);

  // 1. Load Reference Data
  useEffect(() => {
    async function init() {
      setLoadingInitial(true);
      try {
        const [comps, clsRes, instRes] = await Promise.all([
          getCompetitionsAction(),
          getClassesAction(),
          getInstitutionsAction({ limit: 100 }),
        ]);

        setAllCompetitions(comps);
        setAllClasses(clsRes);
        setAllInstitutions(instRes.institutions);

        // Select first individual competition by default
        const indComps = comps.filter((c) => c.participation_format !== "GROUP");
        if (indComps.length > 0) {
          setSelectedCompetitionId(indComps[0].id);
        }

        // Select first school if available
        if (instRes.institutions.length > 0) {
          setSelectedInstitutionId(instRes.institutions[0].id);
        }
      } catch (err) {
        console.error("Failed to load reference data", err);
      } finally {
        setLoadingInitial(false);
      }
    }
    init();
  }, []);

  // Filter Competitions based on format (Individual vs Group)
  const availableCompetitions = useMemo(() => {
    if (participationFormat === "GROUP") {
      return allCompetitions.filter((c) => c.participation_format === "GROUP" || c.participation_format === "BOTH");
    }
    return allCompetitions.filter((c) => c.participation_format === "INDIVIDUAL" || c.participation_format === "BOTH");
  }, [allCompetitions, participationFormat]);

  // When format switches, auto-select a valid competition
  useEffect(() => {
    if (availableCompetitions.length > 0) {
      if (!availableCompetitions.some((c) => c.id === selectedCompetitionId)) {
        setSelectedCompetitionId(availableCompetitions[0].id);
      }
    }
  }, [availableCompetitions, selectedCompetitionId]);

  const activeCompetition = useMemo(() => {
    return allCompetitions.find((c) => c.id === selectedCompetitionId);
  }, [allCompetitions, selectedCompetitionId]);

  // Selected Class details
  const activeClass = useMemo(() => {
    return allClasses.find((c) => c.id === selectedClassId || c.class_name === selectedClassId);
  }, [allClasses, selectedClassId]);

  // Selected School details
  const activeInstitution = useMemo(() => {
    return allInstitutions.find((i) => i.id === selectedInstitutionId);
  }, [allInstitutions, selectedInstitutionId]);

  const effectiveSchoolName = isOtherInstitution
    ? customInstitutionName.trim() || "Custom School"
    : activeInstitution?.institution_name || "Unassigned School";

  // Real-Time Category Eligibility Check
  const eligibility = useMemo(() => {
    if (!activeCompetition || !activeClass) return null;
    const isEligible = activeCompetition.eligible_categories.includes(activeClass.category_name);
    return {
      isEligible,
      categoryName: activeClass.category_name,
      competitionName: activeCompetition.name_english,
      eligibleCategories: activeCompetition.eligible_categories,
    };
  }, [activeCompetition, activeClass]);

  // Existing student search debounce
  useEffect(() => {
    if (!existingStudentSearch || existingStudentSearch.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingExisting(true);
      try {
        const res = await getStudentsAction({ query: existingStudentSearch.trim(), page: 1, limit: 5 });
        setSearchResults(res.students);
      } catch (err) {
        console.error("Student search error", err);
      } finally {
        setSearchingExisting(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [existingStudentSearch]);

  // When an existing student is selected from search
  const handleSelectExistingStudent = (st: Student) => {
    setSelectedMasterStudent(st);
    setStudentName(st.student_name);
    setSelectedClassId(st.class_id);
    setContactNumber(st.parent_phone);
    setContactName(st.parent_guardian_name || "");
    setContactRelation(st.contact_relation || "Father");

    // Also select their institution if present
    if (st.institution_id) {
      setSelectedInstitutionId(st.institution_id);
      setIsOtherInstitution(false);
    }
    setExistingStudentSearch("");
    setSearchResults([]);
  };

  // Duplicate Check
  useEffect(() => {
    async function checkDup() {
      if (!studentName.trim() || !activeClass || !activeCompetition) {
        setDuplicateWarning(null);
        return;
      }
      const dup = await checkDuplicateRegistrationAction({
        studentName: studentName.trim(),
        institutionId: selectedInstitutionId || "other",
        className: activeClass.class_name,
        competitionId: activeCompetition.id,
      });
      if (dup.isDuplicate) {
        setDuplicateWarning(dup.message || "This student is already registered for this competition.");
      } else {
        setDuplicateWarning(null);
      }
    }
    const t = setTimeout(checkDup, 300);
    return () => clearTimeout(t);
  }, [studentName, activeClass, activeCompetition, selectedInstitutionId]);

  // Submit Handler
  const handleEnrollParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmissionError(null);

    if (!studentName.trim()) {
      setSubmissionError("Please enter the student's full name.");
      return;
    }
    if (!selectedClassId) {
      setSubmissionError("Please select the student's class.");
      return;
    }
    if (!contactNumber.trim()) {
      setSubmissionError("Please enter a contact mobile number.");
      return;
    }
    if (isOtherInstitution && !customInstitutionName.trim()) {
      setSubmissionError("Please enter the name of the school or college.");
      return;
    }
    if (!activeCompetition) {
      setSubmissionError("Please select a competition.");
      return;
    }

    if (eligibility && !eligibility.isEligible) {
      setSubmissionError(
        `Eligibility Mismatch: Class ${activeClass?.class_name} falls under "${eligibility.categoryName}", which is not eligible for ${activeCompetition.name_english}.`
      );
      return;
    }

    setIsSubmitting(true);

    try {
      let finalStudentId = selectedMasterStudent?.id;

      // If new student, create master record first
      if (!finalStudentId) {
        const studentRes = await createStudentAction({
          student_name: studentName.trim(),
          institution_id: isOtherInstitution ? "OTHER" : selectedInstitutionId,
          custom_institution_name: isOtherInstitution ? customInstitutionName.trim() : null,
          custom_branch_name: isOtherInstitution ? customBranchName.trim() : null,
          class_id: selectedClassId,
          parent_phone: contactNumber.trim(),
          contact_name: contactName.trim() || null,
          contact_relation: contactRelation.trim() || "Parent",
        });

        if (!studentRes.success || !studentRes.student) {
          setSubmissionError(studentRes.error || "Could not register student profile.");
          setIsSubmitting(false);
          return;
        }
        finalStudentId = studentRes.student.id;
      }

      // Enroll into Competition
      if (participationFormat === "GROUP") {
        if (!teamName.trim()) {
          setSubmissionError("Please enter a Troupe / Team name.");
          setIsSubmitting(false);
          return;
        }

        const groupRes = await createGroupRegistrationAction({
          teamName: teamName.trim(),
          institutionId: selectedInstitutionId || "other",
          competitionId: activeCompetition.id,
          registrationType: "SPOT_REGISTRATION",
          eventDay: activeCompetition.event_day,
          memberStudentIds: [finalStudentId],
          teamLeaderStudentId: finalStudentId,
        });

        if (!groupRes.success || !groupRes.registration) {
          setSubmissionError(groupRes.error || "Failed to confirm group registration.");
          setIsSubmitting(false);
          return;
        }

        setSuccessDetails({
          tokenNumber: groupRes.registration.token_number || "TK-01",
          studentName: `${teamName.trim()} (Lead: ${studentName.trim()})`,
          competitionName: `${activeCompetition.name_telugu} (${activeCompetition.name_english})`,
          schoolName: effectiveSchoolName,
          className: activeClass?.class_name || "",
          venue: groupRes.registration.venue_name || DEFAULT_FESTIVAL_VENUE,
          time: groupRes.registration.scheduled_time || DEFAULT_FESTIVAL_TIME,
        });
      } else {
        // Individual Registration
        const regRes = await createIndividualRegistrationAction({
          studentId: finalStudentId,
          institutionId: selectedInstitutionId || "other",
          competitionId: activeCompetition.id,
          registrationType: "SPOT_REGISTRATION",
          eventDay: activeCompetition.event_day,
        });

        if (!regRes.success || !regRes.registration) {
          setSubmissionError(regRes.error || "Failed to confirm spot registration.");
          setIsSubmitting(false);
          return;
        }

        setSuccessDetails({
          tokenNumber: regRes.registration.token_number || "TK-01",
          studentName: studentName.trim(),
          competitionName: `${activeCompetition.name_telugu} (${activeCompetition.name_english})`,
          schoolName: effectiveSchoolName,
          className: activeClass?.class_name || "",
          venue: regRes.registration.venue_name || DEFAULT_FESTIVAL_VENUE,
          time: regRes.registration.scheduled_time || DEFAULT_FESTIVAL_TIME,
        });
      }
    } catch (err: any) {
      console.error("Registration error:", err);
      setSubmissionError(err?.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Next Student Action (Keeps school pinned!)
  const handleEnrollNext = () => {
    setSuccessDetails(null);
    setStudentName("");
    setSelectedMasterStudent(null);
    setDuplicateWarning(null);
    setSubmissionError(null);
    setTeamName("");

    // If school was NOT pinned, reset it
    if (!isSchoolPinned) {
      setIsOtherInstitution(false);
      setCustomInstitutionName("");
      setCustomBranchName("");
    }

    // Auto-focus student name input for immediate next entry
    setTimeout(() => {
      studentNameInputRef.current?.focus();
    }, 100);
  };

  if (loadingInitial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <RefreshCw className="h-8 w-8 text-orange-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-700">Loading Spot Registration Desk...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* High-Contrast Classic Header */}
      <div className="bg-gradient-to-r from-orange-700 via-amber-700 to-orange-800 text-white p-6 rounded-2xl shadow-lg border border-orange-900">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-white/20 text-white mb-2 backdrop-blur-xs">
              <Zap className="h-3.5 w-3.5 fill-current text-amber-300" />
              Event Days Spot Enrollment Counter
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white">
              Fast Spot Registration Desk
            </h1>
            <p className="text-sm text-orange-100 mt-1">
              Akondi Simhachalam Services Trust • Bharatiya Samskruti Utsav 2026
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/reports/judge-sheets"
              className="px-4 py-2 bg-white text-orange-800 rounded-xl font-bold text-xs hover:bg-orange-50 transition-colors shadow-sm inline-flex items-center gap-2"
            >
              <span>🖨️ Judge Calling Sheets</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Registration Form */}
      <form onSubmit={handleEnrollParticipant} className="space-y-6">
        {/* Step 1: Format Toggle (Individual vs Group) */}
        <div className="bg-white p-4 rounded-xl border-2 border-slate-300 shadow-xs flex items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              Step 1: Participation Format
            </span>
            <strong className="text-base text-slate-900 font-extrabold">
              {participationFormat === "INDIVIDUAL" ? "Individual Solo Contestant" : "Group / Troupe Performance"}
            </strong>
          </div>
          <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-300">
            <button
              type="button"
              onClick={() => setParticipationFormat("INDIVIDUAL")}
              className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                participationFormat === "INDIVIDUAL"
                  ? "bg-orange-700 text-white shadow-sm"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span>Individual</span>
            </button>
            <button
              type="button"
              onClick={() => setParticipationFormat("GROUP")}
              className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                participationFormat === "GROUP"
                  ? "bg-orange-700 text-white shadow-sm"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Group / Troupe</span>
            </button>
          </div>
        </div>

        {/* Step 2: Select Competition (Clean Telugu & English Names, NO CODES) */}
        <div className="bg-white p-5 rounded-xl border-2 border-slate-300 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Step 2: Select Competition (Day 1, 2, or 3)
            </label>
            <span className="text-xs font-semibold text-slate-500">
              Showing {availableCompetitions.length} {participationFormat.toLowerCase()} events
            </span>
          </div>

          <select
            value={selectedCompetitionId}
            onChange={(e) => setSelectedCompetitionId(e.target.value)}
            className="w-full px-4 py-3 bg-white border-2 border-slate-400 rounded-xl text-base font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-orange-600 focus:border-orange-600 shadow-xs"
          >
            {availableCompetitions.map((comp) => (
              <option key={comp.id} value={comp.id} className="py-2">
                {comp.name_telugu} ({comp.name_english}) — Day {comp.event_day}
              </option>
            ))}
          </select>

          {/* Venue & Default Time Information */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 pt-1">
            <span className="inline-flex items-center gap-1.5 bg-orange-50 border border-orange-200 px-2.5 py-1 rounded-lg text-orange-900 font-bold">
              <MapPin className="h-3.5 w-3.5 text-orange-700" />
              Venue: {DEFAULT_FESTIVAL_VENUE}
            </span>
            <span className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg text-blue-900 font-bold">
              <Clock className="h-3.5 w-3.5 text-blue-700" />
              Scheduled Time: {DEFAULT_FESTIVAL_TIME}
            </span>
            <span className="text-slate-500">
              Eligible Categories: <strong className="text-slate-800">{activeCompetition?.eligible_categories.join(", ")}</strong>
            </span>
          </div>
        </div>

        {/* Step 3: Pinned School Bar (The 30+ Students Feature) */}
        <div className="bg-amber-50/70 p-5 rounded-xl border-2 border-amber-300 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Pin className="h-4 w-4 text-orange-700 fill-orange-700" />
              <label className="text-xs font-extrabold uppercase tracking-wider text-orange-950">
                Step 3: School / College (Pinned for Batch Entry)
              </label>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isSchoolPinned}
                onChange={(e) => setIsSchoolPinned(e.target.checked)}
                className="rounded-sm border-slate-400 text-orange-700 focus:ring-orange-600 h-4 w-4"
              />
              <span>Keep school pinned for next students (30+ students batch)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Select Existing School / College
              </label>
              <select
                value={isOtherInstitution ? "OTHER" : selectedInstitutionId}
                onChange={(e) => {
                  if (e.target.value === "OTHER") {
                    setIsOtherInstitution(true);
                  } else {
                    setIsOtherInstitution(false);
                    setSelectedInstitutionId(e.target.value);
                  }
                }}
                className="w-full px-3 py-2.5 bg-white border-2 border-slate-400 rounded-xl text-sm font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-orange-600 focus:border-orange-600"
              >
                {allInstitutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.institution_name} ({inst.city})
                  </option>
                ))}
                <option value="OTHER" className="font-extrabold text-orange-800">
                  ➕ Other (Type School / College Name)
                </option>
              </select>
            </div>

            {isOtherInstitution && (
              <div className="space-y-2 md:col-span-2 bg-white p-3 rounded-xl border border-amber-300">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1">
                      School / College Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Sri Chaitanya Techno School"
                      value={customInstitutionName}
                      onChange={(e) => setCustomInstitutionName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-400 rounded-lg text-sm font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-orange-600"
                      required={isOtherInstitution}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1">
                      Branch / Campus Name (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. MVP Colony Branch"
                      value={customBranchName}
                      onChange={(e) => setCustomBranchName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-400 rounded-lg text-sm font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-orange-600"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Step 4: Participant Entry Fields (No DOB, No Email, Simplified Contact) */}
        <div className="bg-white p-5 rounded-xl border-2 border-slate-300 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <label className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              Step 4: Participant Details
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search previously enrolled student..."
                value={existingStudentSearch}
                onChange={(e) => setExistingStudentSearch(e.target.value)}
                className="text-xs px-3 py-1.5 pl-8 bg-slate-50 border border-slate-300 rounded-lg w-64 focus:bg-white focus:ring-2 focus:ring-orange-600"
              />
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              {searchingExisting && (
                <RefreshCw className="h-3 w-3 text-orange-600 animate-spin absolute right-2.5 top-1/2 -translate-y-1/2" />
              )}

              {/* Search dropdown */}
              {searchResults.length > 0 && (
                <div className="absolute right-0 top-full mt-1 w-80 bg-white border-2 border-slate-400 rounded-xl shadow-xl z-30 divide-y divide-slate-100 max-h-48 overflow-y-auto">
                  {searchResults.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleSelectExistingStudent(s)}
                      className="w-full text-left p-2.5 hover:bg-orange-50 transition-colors flex items-center justify-between"
                    >
                      <div>
                        <strong className="text-xs font-bold text-slate-900 block">{s.student_name}</strong>
                        <span className="text-[11px] text-slate-500 block">
                          {s.class_name} • {s.institution_name}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">{s.parent_phone}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Group Name (if group format) */}
          {participationFormat === "GROUP" && (
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Troupe / Team Name *
              </label>
              <input
                type="text"
                placeholder="e.g. Vijayanagara Folk Dance Troupe"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border-2 border-slate-400 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-orange-600"
                required
              />
            </div>
          )}

          {/* Student Name & Class */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                {participationFormat === "GROUP" ? "Team Leader / Primary Student Name *" : "Student Full Name *"}
              </label>
              <input
                ref={studentNameInputRef}
                type="text"
                placeholder="e.g. Chanakya Akondi"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border-2 border-slate-400 rounded-xl text-base font-bold text-slate-900 focus:ring-2 focus:ring-orange-600"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Class * (Auto-assigns Category)
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border-2 border-slate-400 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-orange-600"
                required
              >
                <option value="">-- Select Class --</option>
                {allClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.class_name} ({cls.category_name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Real-Time Category Eligibility Banner */}
          {eligibility && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                eligibility.isEligible
                  ? "bg-emerald-50 border-emerald-300 text-emerald-900 font-bold"
                  : "bg-red-50 border-red-300 text-red-900 font-bold"
              }`}
            >
              <div className="flex items-center gap-2">
                {eligibility.isEligible ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                )}
                <span>
                  Category: <strong>{eligibility.categoryName}</strong> —{" "}
                  {eligibility.isEligible
                    ? `Eligible for ${activeCompetition?.name_english}`
                    : `NOT ELIGIBLE for ${activeCompetition?.name_english} (Requires: ${eligibility.eligibleCategories.join(", ")})`}
                </span>
              </div>
            </div>
          )}

          {/* Duplicate Warning */}
          {duplicateWarning && (
            <div className="p-3 rounded-xl bg-amber-50 border-2 border-amber-400 text-amber-900 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>{duplicateWarning}</span>
            </div>
          )}

          {/* Contact Details (Simplified to 3 simple text inputs) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Contact Mobile Number *
              </label>
              <input
                type="tel"
                placeholder="e.g. 9100604935"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-orange-600"
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Contact Person Name
              </label>
              <input
                type="text"
                placeholder="e.g. S. V. Murthy"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-orange-600"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Relation (Text)
              </label>
              <input
                type="text"
                placeholder="e.g. Father / Mother / Teacher"
                value={contactRelation}
                onChange={(e) => setContactRelation(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-orange-600"
              />
            </div>
          </div>
        </div>

        {/* Error message */}
        {submissionError && (
          <div className="p-4 rounded-xl bg-red-100 border-2 border-red-500 text-red-950 text-sm font-bold flex items-center gap-2.5 shadow-sm">
            <AlertTriangle className="h-5 w-5 text-red-700 shrink-0" />
            <span>{submissionError}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isSubmitting || Boolean(eligibility && !eligibility.isEligible)}
            className="w-full sm:w-auto px-8 py-3.5 bg-orange-700 hover:bg-orange-800 text-white rounded-xl font-extrabold text-base shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="h-5 w-5 animate-spin" />
                <span>Confirming Spot Registration...</span>
              </>
            ) : (
              <>
                <Zap className="h-5 w-5 fill-current text-amber-300" />
                <span>⚡ Confirm & Issue Spot Registration</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Clean Success Confirmation Pop-up Card */}
      {successDetails && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl border-4 border-emerald-600 max-w-md w-full p-6 shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <div>
              <span className="text-xs font-black uppercase tracking-widest text-emerald-700 block">
                Registration Successful
              </span>
              <h2 className="text-xl font-black text-slate-900 mt-1">
                Participant Enrolled
              </h2>
            </div>

            {/* Prominent Token Number Badge */}
            <div className="bg-gradient-to-br from-orange-50 to-amber-100 border-2 border-orange-500 rounded-2xl p-4 shadow-sm">
              <span className="text-xs font-extrabold text-orange-800 block uppercase tracking-wider">
                Assigned Token Number
              </span>
              <div className="text-4xl font-black text-orange-900 tracking-tight my-1">
                {successDetails.tokenNumber}
              </div>
              <span className="text-[11px] font-semibold text-slate-600 block">
                Hand over physical pre-printed token card <strong>{successDetails.tokenNumber}</strong>
              </span>
            </div>

            {/* Clean Participant Details */}
            <div className="text-left bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Participant:</span>
                <strong className="text-slate-900 font-bold">{successDetails.studentName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Class:</span>
                <strong className="text-slate-900 font-bold">{successDetails.className}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Competition:</span>
                <strong className="text-slate-900 font-bold">{successDetails.competitionName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">School:</span>
                <strong className="text-slate-900 font-bold">{successDetails.schoolName}</strong>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 text-orange-800">
                <span className="font-semibold">Venue & Time:</span>
                <strong className="font-extrabold">{successDetails.venue} • {successDetails.time}</strong>
              </div>
            </div>

            {/* Single Action: Register Next Student */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleEnrollNext}
                className="w-full py-3 bg-orange-700 hover:bg-orange-800 text-white rounded-xl font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>+ Enroll Next Participant (Same School)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
