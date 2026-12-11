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
  Printer,
  CheckSquare,
  Square,
  FileText,
  ChevronDown,
  Check,
} from "lucide-react";
import { Competition, Registration } from "@/types/registration";
import { Student, ClassGrade } from "@/types/student";
import { Institution } from "@/types/institution";
import {
  getCompetitionsAction,
  createBatchSpotRegistrationsAction,
} from "@/lib/registrations/actions";
import {
  getStudentsAction,
  getClassesAction,
  createStudentAction,
} from "@/lib/students/actions";
import { getInstitutionsAction } from "@/lib/institutions/actions";
import {
  DEFAULT_FESTIVAL_VENUE,
  DEFAULT_FESTIVAL_TIME,
  EVENT_INFO,
  COMPETITION_DEFAULT_TIMINGS,
} from "@/lib/constants";

interface RegisteredSlipItem {
  tokenNumber: string;
  competitionNameEnglish: string;
  competitionNameTelugu: string;
  competitionCode: string;
  venueName: string;
  scheduledTime: string;
  eventDay: number;
  studentName: string;
  className: string;
  categoryName: string;
  schoolName: string;
  registrationCode: string;
  parentPhone: string;
  teamMembers?: string[];
  isGroup: boolean;
}

function getVenueForCompetition(comp: Competition): string {
  if ((comp as any).venue_name) return (comp as any).venue_name;
  if (comp.competition_code === "COMP-01" || comp.competition_code === "COMP-07" || comp.competition_code === "COMP-11") {
    return "AGK Premises";
  }
  if (comp.competition_code === "COMP-03" || comp.competition_code === "COMP-09" || comp.competition_code === "COMP-12" || comp.competition_code === "COMP-14") {
    return "Open Dias";
  }
  if (comp.competition_code === "COMP-02" || comp.competition_code === "COMP-06" || comp.competition_code === "COMP-08" || comp.competition_code === "COMP-10" || comp.competition_code === "COMP-13") {
    return "Sponsored Area";
  }
  return "All Areas";
}

export default function SpotRegistrationDeskPage() {
  // Format Selection (Individual vs Group)
  const [participationFormat, setParticipationFormat] = useState<"INDIVIDUAL" | "GROUP">("INDIVIDUAL");

  // Reference Data
  const [allCompetitions, setAllCompetitions] = useState<Competition[]>([]);
  const [allClasses, setAllClasses] = useState<ClassGrade[]>([]);
  const [allInstitutions, setAllInstitutions] = useState<Institution[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Pinned School & Searchable Dropdown
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string>("");
  const [isOtherInstitution, setIsOtherInstitution] = useState(false);
  const [customInstitutionName, setCustomInstitutionName] = useState("");
  const [customBranchName, setCustomBranchName] = useState("");
  const [customPlaceName, setCustomPlaceName] = useState("");
  const [isSchoolPinned, setIsSchoolPinned] = useState(true);
  const [schoolDropdownOpen, setSchoolDropdownOpen] = useState(false);
  const [schoolSearchQuery, setSchoolSearchQuery] = useState("");
  const schoolDropdownRef = useRef<HTMLDivElement>(null);
  const schoolSearchInputRef = useRef<HTMLInputElement>(null);

  // Participant Form
  const [studentName, setStudentName] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactRelation, setContactRelation] = useState("Father");

  // Group Details (Dynamic Team Members)
  const [additionalMembers, setAdditionalMembers] = useState<string[]>([]);

  // Multi-Competition Selection (Checkboxes)
  const [selectedCompetitionIds, setSelectedCompetitionIds] = useState<string[]>([]);

  // Auto-search existing students in the festival
  const [existingStudentSearch, setExistingStudentSearch] = useState("");
  const [searchResults, setSearchResults] = useState<Student[]>([]);
  const [searchingExisting, setSearchingExisting] = useState(false);
  const [selectedMasterStudent, setSelectedMasterStudent] = useState<Student | null>(null);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  // Success Confirmation State (Holds all registered slips)
  const [successSlips, setSuccessSlips] = useState<RegisteredSlipItem[] | null>(null);

  // Print Target: null means print all slips; string means print a single competition code
  const [activePrintTarget, setActivePrintTarget] = useState<string | null>(null);

  // Day Filter for Step 4 Competitions: '1' | '2' | '3' | 'ALL' (defaults to '1' so only that specific day's competitions are shown)
  const [selectedDayFilter, setSelectedDayFilter] = useState<string>("1");

  const studentNameInputRef = useRef<HTMLInputElement>(null);

  // 1. Load Reference Data
  useEffect(() => {
    async function init() {
      setLoadingInitial(true);
      try {
        const [comps, clsRes, instRes] = await Promise.all([
          getCompetitionsAction(),
          getClassesAction(),
          getInstitutionsAction({ limit: 500, sortBy: "name", sortOrder: "asc" }),
        ]);

        const sortedInstitutions = [...instRes.institutions].sort((a, b) =>
          a.institution_name.localeCompare(b.institution_name)
        );

        setAllCompetitions(comps);
        setAllClasses(clsRes);
        setAllInstitutions(sortedInstitutions);

        // Select first school if available; otherwise allow custom school entry
        if (sortedInstitutions.length > 0) {
          setSelectedInstitutionId(sortedInstitutions[0].id);
        } else {
          setIsOtherInstitution(true);
        }
      } catch (err) {
        console.error("Failed to load reference data", err);
      } finally {
        setLoadingInitial(false);
      }
    }
    init();
  }, []);

  // Selected Class details
  const activeClass = useMemo(() => {
    return allClasses.find((c) => c.id === selectedClassId || c.class_name === selectedClassId);
  }, [allClasses, selectedClassId]);

  // Selected School details
  const activeInstitution = useMemo(() => {
    return allInstitutions.find((i) => i.id === selectedInstitutionId);
  }, [allInstitutions, selectedInstitutionId]);

  const filteredInstitutions = useMemo(() => {
    const q = schoolSearchQuery.trim().toLowerCase();
    if (!q) return allInstitutions;
    return allInstitutions.filter(
      (inst) =>
        inst.institution_name.toLowerCase().includes(q) ||
        (inst.city || "").toLowerCase().includes(q) ||
        inst.institution_code.toLowerCase().includes(q)
    );
  }, [allInstitutions, schoolSearchQuery]);

  // Close school search dropdown on outside click
  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        schoolDropdownRef.current &&
        !schoolDropdownRef.current.contains(e.target as Node)
      ) {
        setSchoolDropdownOpen(false);
      }
    }
    if (schoolDropdownOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
      setTimeout(() => schoolSearchInputRef.current?.focus(), 20);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [schoolDropdownOpen]);

  const effectiveSchoolName = isOtherInstitution
    ? customInstitutionName.trim() || "Custom School"
    : activeInstitution?.institution_name || "Unassigned School";

  // Dynamic Eligible Competitions based on Class and Format (Across all days)
  const categoryCompetitions = useMemo(() => {
    if (!activeClass) return [];
    return allCompetitions.filter((c) => {
      // 1. Format check
      const formatMatch =
        participationFormat === "GROUP"
          ? c.participation_format === "GROUP" || c.participation_format === "BOTH"
          : c.participation_format === "INDIVIDUAL" || c.participation_format === "BOTH";

      // 2. Category eligibility check
      const categoryMatch = c.eligible_categories.includes(activeClass.category_name);

      return formatMatch && categoryMatch;
    });
  }, [allCompetitions, activeClass, participationFormat]);

  // Dynamic Eligible Competitions filtered by Specific Day ('1' | '2' | '3' | 'ALL')
  const eligibleCompetitions = useMemo(() => {
    if (selectedDayFilter === "ALL") return categoryCompetitions;
    return categoryCompetitions.filter((c) => c.event_day === Number(selectedDayFilter));
  }, [categoryCompetitions, selectedDayFilter]);

  // When class or format changes, auto-select all eligible competitions by default
  useEffect(() => {
    if (eligibleCompetitions.length > 0) {
      setSelectedCompetitionIds(eligibleCompetitions.map((c) => c.id));
    } else {
      setSelectedCompetitionIds([]);
    }
  }, [eligibleCompetitions]);

  const toggleCompetition = (id: string) => {
    setSelectedCompetitionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    setSelectedCompetitionIds(eligibleCompetitions.map((c) => c.id));
  };

  const handleClearAll = () => {
    setSelectedCompetitionIds([]);
  };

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

  const handleSelectExistingStudent = (st: Student) => {
    setSelectedMasterStudent(st);
    setStudentName(st.student_name);
    setSelectedClassId(st.class_id);
    setContactNumber(st.parent_phone);
    setContactName(st.parent_guardian_name || "");
    setContactRelation(st.contact_relation || "Father");

    if (st.institution_id) {
      setSelectedInstitutionId(st.institution_id);
      setIsOtherInstitution(false);
    }
    setExistingStudentSearch("");
    setSearchResults([]);
  };

  // Group team member helpers
  const handleAddMember = () => {
    setAdditionalMembers((prev) => [...prev, ""]);
  };

  const handleUpdateMember = (index: number, val: string) => {
    setAdditionalMembers((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  };

  const handleRemoveMember = (index: number) => {
    setAdditionalMembers((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit Handler: Multi-Competition Registration in One Shot
  const handleEnrollParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmissionError(null);

    if (!studentName.trim()) {
      setSubmissionError("Please enter the student's full name.");
      return;
    }
    if (!selectedClassId) {
      setSubmissionError("Please select the student's class to view eligible competitions.");
      return;
    }
    if (selectedCompetitionIds.length === 0) {
      setSubmissionError("Please check at least one eligible competition for participation.");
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

    setIsSubmitting(true);

    try {
      let finalStudentId = selectedMasterStudent?.id;

      // 1. If new student, create master student record
      if (!finalStudentId) {
        const studentRes = await createStudentAction({
          student_name: studentName.trim(),
          institution_id: isOtherInstitution ? "OTHER" : selectedInstitutionId,
          custom_institution_name: isOtherInstitution ? customInstitutionName.trim() : null,
          custom_branch_name: customBranchName.trim() || null,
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

      // 2. Call Multi-Competition Batch Spot Registration
      const extraMembers = additionalMembers.map((m) => m.trim()).filter(Boolean);

      const batchRes = await createBatchSpotRegistrationsAction({
        studentId: finalStudentId,
        institutionId: isOtherInstitution ? "OTHER" : selectedInstitutionId,
        branchId: customBranchName.trim() || undefined,
        placeName: customPlaceName.trim() || undefined,
        competitionIds: selectedCompetitionIds,
        participationFormat: participationFormat,
        additionalMemberNames: extraMembers,
        teamName: `${studentName.trim()}'s Troupe`,
      });

      if (!batchRes.success || !batchRes.registrations || batchRes.registrations.length === 0) {
        setSubmissionError(batchRes.error || "Failed to complete spot registrations.");
        setIsSubmitting(false);
        return;
      }

      // 3. Prepare printable slips for all confirmed registrations
      const fullSchoolName =
        effectiveSchoolName +
        (customBranchName.trim() ? ` - ${customBranchName.trim()}` : "") +
        (customPlaceName.trim() ? ` (${customPlaceName.trim()})` : "");

      const slips: RegisteredSlipItem[] = batchRes.registrations.map((reg) => {
        const matchedComp = allCompetitions.find((c) => c.id === reg.competition_id || c.competition_code === reg.competition_code);
        const venueName = reg.venue_name || (matchedComp ? getVenueForCompetition(matchedComp) : DEFAULT_FESTIVAL_VENUE);

        return {
          tokenNumber: reg.token_number || "TK-01",
          competitionNameEnglish: reg.competition_name_english,
          competitionNameTelugu: reg.competition_name_telugu || (matchedComp ? matchedComp.name_telugu : reg.competition_name_english),
          competitionCode: reg.competition_code,
          venueName,
          scheduledTime:
            reg.scheduled_time ||
            COMPETITION_DEFAULT_TIMINGS[reg.competition_code]?.label ||
            DEFAULT_FESTIVAL_TIME,
          eventDay: reg.event_day || 1,
          studentName: studentName.trim(),
          className: activeClass?.class_name || "",
          categoryName: activeClass?.category_name || "General",
          schoolName: fullSchoolName,
          registrationCode: reg.registration_code,
          parentPhone: contactNumber.trim(),
          teamMembers: extraMembers,
          isGroup: participationFormat === "GROUP",
        };
      });

      setSuccessSlips(slips);
    } catch (err: any) {
      console.error("Spot registration error:", err);
      setSubmissionError(err?.message || "An unexpected error occurred during registration.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset for next student
  const handleEnrollNext = () => {
    setSuccessSlips(null);
    setActivePrintTarget(null);
    setStudentName("");
    setSelectedMasterStudent(null);
    setSubmissionError(null);
    setAdditionalMembers([]);

    if (!isSchoolPinned) {
      setIsOtherInstitution(false);
      setCustomInstitutionName("");
      setCustomBranchName("");
      setCustomPlaceName("");
    }

    // Keep class selected or clear? Keeping class allows batch entry for same grade!
    setTimeout(() => {
      studentNameInputRef.current?.focus();
    }, 100);
  };

  // Print Helpers
  const handlePrintAll = () => {
    setActivePrintTarget(null);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handlePrintSingle = (compCode: string) => {
    setActivePrintTarget(compCode);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const slipsToPrint = useMemo(() => {
    if (!successSlips) return [];
    if (!activePrintTarget) return successSlips;
    return successSlips.filter((s) => s.competitionCode === activePrintTarget);
  }, [successSlips, activePrintTarget]);

  if (loadingInitial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <RefreshCw className="h-8 w-8 text-orange-600 animate-spin" />
        <p className="text-sm font-semibold text-slate-700">Loading Spot Registration Desk...</p>
      </div>
    );
  }

  return (
    <>
      {/* Thermal Bill Receipt Printer Stylesheet (Dedicated 80mm / 58mm Roll) */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
          @page {
            size: 80mm auto;
            margin: 0 !important;
          }
          @media print {
            html, body {
              width: 80mm !important;
              height: auto !important;
              min-height: 0 !important;
              max-height: none !important;
              margin: 0 !important;
              padding: 0 !important;
              overflow: visible !important;
              background: #fff !important;
            }
            aside, nav, header, footer, [role="navigation"] {
              display: none !important;
            }
            main {
              margin: 0 !important;
              padding: 0 !important;
              min-height: 0 !important;
              width: 80mm !important;
            }
            #printable-token-slips {
              display: block !important;
              position: static !important;
              width: 76mm !important;
              max-width: 76mm !important;
              margin: 0 auto !important;
              padding: 0 !important;
              background: #fff !important;
            }
            .token-slip-page {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
              page-break-after: always !important;
              break-after: page !important;
              width: 76mm !important;
              max-width: 76mm !important;
              margin: 0 auto !important;
              padding: 1.5mm 1mm !important;
              box-sizing: border-box !important;
              background: white !important;
              color: black !important;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, monospace;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .token-slip-page:last-child,
            .token-slip-page:last-of-type {
              page-break-after: avoid !important;
              break-after: avoid !important;
              margin-bottom: 0 !important;
              padding-bottom: 0 !important;
            }
          }
        `,
        }}
      />

      {/* Screen Registration Form & Modals (print:hidden so 0 height and 0 extra blank pages during print) */}
      <div className="max-w-4xl mx-auto space-y-6 pb-16 print:hidden">

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-orange-700 via-amber-700 to-orange-800 text-white p-6 rounded-2xl shadow-lg border border-orange-900">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-white/20 text-white mb-2 backdrop-blur-xs">
              <Zap className="h-3.5 w-3.5 fill-current text-amber-300" />
              Multi-Competition Spot Enrollment Counter
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white">
              Fast Spot Registration Desk
            </h1>
            <p className="text-sm text-orange-100 mt-1">
              Akondi Simhachalam Services Trust &bull; Bharatiya Samskruti Utsav 2026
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

      {/* Registration Form */}
      <form onSubmit={handleEnrollParticipant} className="space-y-6">
        {/* Step 1: Format Toggle */}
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

        {/* Step 2: School / College Details (Pinned for Batch Entry) */}
        <div className="bg-amber-50/70 p-5 rounded-xl border-2 border-amber-300 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Pin className="h-4 w-4 text-orange-700 fill-orange-700" />
              <label className="text-xs font-extrabold uppercase tracking-wider text-orange-950">
                Step 2: School / College (Pinned for Batch Entry)
              </label>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isSchoolPinned}
                onChange={(e) => setIsSchoolPinned(e.target.checked)}
                className="rounded-sm border-slate-400 text-orange-700 focus:ring-orange-600 h-4 w-4"
              />
              <span>Keep school pinned for next students</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="md:col-span-2 relative" ref={schoolDropdownRef}>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Select School / College *{" "}
                <span className="font-normal text-slate-500">
                  ({allInstitutions.length} loaded — click to search)
                </span>
              </label>

              {/* Searchable Dropdown Trigger */}
              <button
                type="button"
                onClick={() => setSchoolDropdownOpen((open) => !open)}
                className="w-full px-3.5 py-2.5 bg-white border-2 border-slate-400 rounded-xl text-sm font-bold text-slate-900 flex items-center justify-between gap-2 text-left hover:border-orange-500 focus:outline-hidden focus:ring-2 focus:ring-orange-600 focus:border-orange-600 transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0 truncate">
                  <Building2 className="h-4 w-4 text-orange-700 shrink-0" />
                  <span className="truncate">
                    {isOtherInstitution
                      ? customInstitutionName.trim()
                        ? `New: ${customInstitutionName.trim()}`
                        : "➕ Other School / College"
                      : activeInstitution
                      ? `${activeInstitution.institution_name}${
                          activeInstitution.city ? ` (${activeInstitution.city})` : ""
                        }`
                      : "Search and select school / college..."}
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-500 shrink-0 transition-transform ${
                    schoolDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Searchable Dropdown Menu */}
              {schoolDropdownOpen && (
                <div className="absolute left-0 right-0 z-40 mt-1.5 bg-white border-2 border-orange-400 rounded-xl shadow-xl overflow-hidden">
                  <div className="p-2 border-b border-slate-100 bg-amber-50/50 flex items-center gap-2">
                    <Search className="h-4 w-4 text-slate-400 shrink-0 ml-1" />
                    <input
                      ref={schoolSearchInputRef}
                      type="text"
                      value={schoolSearchQuery}
                      onChange={(e) => setSchoolSearchQuery(e.target.value)}
                      placeholder="Type school name, city, or code..."
                      className="w-full py-1.5 px-1 bg-transparent text-sm font-medium text-slate-900 focus:outline-hidden"
                    />
                    {schoolSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setSchoolSearchQuery("")}
                        className="p-1 text-slate-400 hover:text-slate-700"
                        title="Clear search"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                    {filteredInstitutions.length === 0 ? (
                      <div className="px-3.5 py-4 text-xs text-slate-500 text-center">
                        No matching schools found for &quot;{schoolSearchQuery}&quot;.
                      </div>
                    ) : (
                      filteredInstitutions.map((inst) => {
                        const isSelected = !isOtherInstitution && selectedInstitutionId === inst.id;
                        return (
                          <button
                            key={inst.id}
                            type="button"
                            onClick={() => {
                              setIsOtherInstitution(false);
                              setSelectedInstitutionId(inst.id);
                              if (!customPlaceName && inst.city) {
                                setCustomPlaceName(inst.city);
                              }
                              setSchoolDropdownOpen(false);
                              setSchoolSearchQuery("");
                            }}
                            className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-amber-50 transition-colors ${
                              isSelected ? "bg-amber-100/70" : ""
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-slate-900 truncate">
                                {inst.institution_name}
                              </div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                                <span className="font-mono">{inst.institution_code}</span>
                                <span>•</span>
                                <span>{inst.institution_type}</span>
                                {inst.city && (
                                  <>
                                    <span>•</span>
                                    <span>{inst.city}</span>
                                  </>
                                )}
                              </div>
                            </div>
                            {isSelected && (
                              <Check className="h-4 w-4 text-orange-700 shrink-0" />
                            )}
                          </button>
                        );
                      })
                    )}

                    {/* Quick Add Custom / Other School Option */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsOtherInstitution(true);
                        if (schoolSearchQuery.trim()) {
                          setCustomInstitutionName(schoolSearchQuery.trim());
                        }
                        setSchoolDropdownOpen(false);
                        setSchoolSearchQuery("");
                      }}
                      className="w-full px-3.5 py-2.5 text-left bg-orange-50/70 hover:bg-orange-100 text-orange-900 font-extrabold text-xs flex items-center justify-between gap-2"
                    >
                      <span>
                        ➕{" "}
                        {schoolSearchQuery.trim()
                          ? `Use "${schoolSearchQuery.trim()}" as New School / College`
                          : "Other School / College (Enter Manually)"}
                      </span>
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {isOtherInstitution && (
              <div className="space-y-2 md:col-span-2 bg-white p-3 rounded-xl border border-amber-300">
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
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Branch (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Main Branch, Campus 2"
                value={customBranchName}
                onChange={(e) => setCustomBranchName(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-orange-600"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Place Name (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Amalapuram, Rajahmundry"
                value={customPlaceName}
                onChange={(e) => setCustomPlaceName(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-orange-600"
              />
            </div>
          </div>
        </div>

        {/* Step 3: Participant Details (Name, Class, Contact) */}
        <div className="bg-white p-5 rounded-xl border-2 border-slate-300 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <label className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              Step 3: Participant Details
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
                          {s.class_name} &bull; {s.institution_name}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded">
                        Select
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                {participationFormat === "GROUP" ? "Lead Team Member Full Name *" : "Student Full Name *"}
              </label>
              <input
                ref={studentNameInputRef}
                type="text"
                placeholder="e.g. S. Sai Krishna"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-orange-600"
                required
                autoFocus
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Class / Grade (Determines Eligible Competitions) *
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full px-3 py-2 bg-white border-2 border-slate-400 rounded-lg text-sm font-bold text-slate-900 focus:ring-2 focus:ring-orange-600"
                required
              >
                <option value="">-- Choose Class / Grade --</option>
                {allClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.class_name} ({cls.category_name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Contact Mobile Number *
              </label>
              <input
                type="tel"
                placeholder="10-digit mobile number"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value.replace(/[^0-9]/g, "").slice(0, 10))}
                className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-orange-600"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Contact Person Name & Relation
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Person Name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-orange-600"
                />
                <input
                  type="text"
                  placeholder="Father / Teacher"
                  value={contactRelation}
                  onChange={(e) => setContactRelation(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-400 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-orange-600"
                />
              </div>
            </div>
          </div>

          {/* Group Extra Members */}
          {participationFormat === "GROUP" && (
            <div className="pt-3 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">
                    Additional Team Members
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Main participant &quot;<strong>{studentName || "Primary Member"}</strong>&quot; is already included as the lead member.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddMember}
                  className="px-3 py-1.5 bg-[#426C5B] hover:bg-[#315245] text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Team Member</span>
                </button>
              </div>

              {additionalMembers.length === 0 ? (
                <div className="p-3 rounded-lg bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                  No additional members added yet. Click &quot;+ Add Team Member&quot; to include more performers.
                </div>
              ) : (
                <div className="space-y-2">
                  {additionalMembers.map((member, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500 w-6 text-center">
                        #{index + 2}
                      </span>
                      <input
                        type="text"
                        placeholder={`Team Member #${index + 2} Name`}
                        value={member}
                        onChange={(e) => handleUpdateMember(index, e.target.value)}
                        className="flex-1 px-3 py-2 bg-white border border-slate-400 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-orange-600"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(index)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Remove member"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 4: Dynamic Eligible Competitions with Multi-Select Checkboxes */}
        <div className="bg-white p-5 rounded-xl border-2 border-slate-300 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-orange-700" />
                <label className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                  Step 4: Eligible Competitions for Participation
                </label>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeClass ? (
                  <>
                    Showing{" "}
                    <strong className="text-orange-950 font-bold">
                      {selectedDayFilter === "ALL" ? "All 3 Days" : `Day ${selectedDayFilter} Only`}
                    </strong>{" "}
                    competitions eligible for <strong>{activeClass.class_name}</strong> (Category:{" "}
                    <span className="font-bold text-[#426C5B] bg-[#E8F0EB] px-2 py-0.5 rounded">
                      {activeClass.category_name}
                    </span>
                    )
                  </>
                ) : (
                  "Please select the student's class above to display eligible competitions."
                )}
              </p>
            </div>

            {eligibleCompetitions.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">
                  {selectedCompetitionIds.length} of {eligibleCompetitions.length} selected
                </span>
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="px-2.5 py-1 text-[11px] font-bold text-orange-800 bg-orange-100 hover:bg-orange-200 rounded-md transition-colors cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="px-2.5 py-1 text-[11px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            )}
          </div>

          {/* Event Day Quick Filter Tabs */}
          {activeClass && (
            <div className="bg-gradient-to-r from-orange-50/60 to-amber-50/40 border border-orange-200/80 p-2.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <Calendar className="h-4 w-4 text-orange-600" />
                <span>Filter by Event Day:</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  {
                    id: "1",
                    label: "Day 1",
                    date: "17 Dec",
                    count: categoryCompetitions.filter((c) => c.event_day === 1).length,
                  },
                  {
                    id: "2",
                    label: "Day 2",
                    date: "18 Dec",
                    count: categoryCompetitions.filter((c) => c.event_day === 2).length,
                  },
                  {
                    id: "3",
                    label: "Day 3",
                    date: "19 Dec",
                    count: categoryCompetitions.filter((c) => c.event_day === 3).length,
                  },
                  {
                    id: "ALL",
                    label: "All Days",
                    date: "17-19 Dec",
                    count: categoryCompetitions.length,
                  },
                ].map((day) => {
                  const isActive = selectedDayFilter === day.id;
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => setSelectedDayFilter(day.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                        isActive
                          ? "bg-orange-700 text-white shadow-sm ring-2 ring-orange-500/50"
                          : "bg-white text-slate-700 border border-slate-300 hover:bg-orange-50/50"
                      }`}
                    >
                      <span>
                        {day.label} <span className="opacity-75 font-normal">({day.date})</span>
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {day.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!selectedClassId ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2">
              <Trophy className="h-8 w-8 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-slate-700">Select Student&apos;s Class Above</div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Once the student&apos;s class is chosen, the system will automatically display all eligible competitions as checkboxes.
              </p>
            </div>
          ) : eligibleCompetitions.length === 0 ? (
            <div className="p-6 rounded-xl bg-amber-50 border border-amber-300 text-center space-y-2">
              <AlertTriangle className="h-8 w-8 text-amber-600 mx-auto" />
              <div className="text-sm font-bold text-amber-900">
                No Competitions Available for this Category on {selectedDayFilter === "ALL" ? "any day" : `Day ${selectedDayFilter}`} in {participationFormat} format
              </div>
              <p className="text-xs text-amber-700 max-w-sm mx-auto">
                No competitions match class &quot;{activeClass?.class_name}&quot; for {selectedDayFilter === "ALL" ? "the selected criteria" : `Day ${selectedDayFilter}`}. Try selecting another Day above or click &quot;All Days&quot;, or toggle between Individual and Group formats.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {eligibleCompetitions.map((comp) => {
                const isChecked = selectedCompetitionIds.includes(comp.id);
                const venueName = getVenueForCompetition(comp);

                return (
                  <div
                    key={comp.id}
                    onClick={() => toggleCompetition(comp.id)}
                    className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 select-none ${
                      isChecked
                        ? "bg-orange-50/80 border-orange-600 shadow-sm ring-1 ring-orange-500/20"
                        : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="mt-0.5 shrink-0 text-orange-700">
                      {isChecked ? (
                        <CheckSquare className="h-5 w-5 fill-orange-700 text-white" />
                      ) : (
                        <Square className="h-5 w-5 text-slate-400" />
                      )}
                    </div>

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div>
                        <div className="font-black text-sm text-slate-900 leading-tight">
                          {comp.name_telugu}
                        </div>
                        <div className="text-xs font-bold text-slate-600">
                          {comp.name_english}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-md shadow-2xs">
                          <MapPin className="h-3 w-3 text-orange-600" />
                          <span>{venueName}</span>
                        </span>

                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-md shadow-2xs">
                          <Clock className="h-3 w-3 text-blue-600" />
                          <span>
                            Day {comp.event_day} &bull;{" "}
                            {COMPETITION_DEFAULT_TIMINGS[comp.competition_code]?.label ||
                              DEFAULT_FESTIVAL_TIME}
                          </span>
                        </span>

                        <span className="font-bold text-[#426C5B] bg-[#E8F0EB] px-2 py-0.5 rounded-md">
                          {comp.participation_format === "BOTH" ? "Solo & Group" : comp.participation_format}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Submission Error Banner */}
        {submissionError && (
          <div className="p-4 rounded-xl bg-red-100 border-2 border-red-500 text-red-950 text-sm font-bold flex items-center gap-2.5 shadow-sm">
            <AlertTriangle className="h-5 w-5 text-red-700 shrink-0" />
            <span>{submissionError}</span>
          </div>
        )}

        {/* Action Button: 1-Click Multi-Registration */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isSubmitting || selectedCompetitionIds.length === 0}
            className="w-full sm:w-auto px-8 py-3.5 bg-orange-700 hover:bg-orange-800 text-white rounded-xl font-extrabold text-base shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="h-5 w-5 animate-spin" />
                <span>Enrolling in {selectedCompetitionIds.length} Competition(s)...</span>
              </>
            ) : (
              <>
                <Zap className="h-5 w-5 fill-current text-amber-300" />
                <span>
                  Confirm & Issue Spot Registration
                  {selectedCompetitionIds.length > 0 ? ` (${selectedCompetitionIds.length} Events)` : ""}
                </span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Success Confirmation Modal (With Tokens and Separate Print Options) */}
      {successSlips && successSlips.length > 0 && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl border-4 border-emerald-600 max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="text-center space-y-1">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-inner mb-2">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <span className="text-xs font-black uppercase tracking-widest text-emerald-700 block">
                Registration Successful
              </span>
              <h2 className="text-xl font-black text-slate-900">
                Enrolled in {successSlips.length} Competition(s)
              </h2>
              <p className="text-xs text-slate-600">
                Participant: <strong className="text-slate-900">{successSlips[0].studentName}</strong> &bull;{" "}
                {successSlips[0].className} &bull; {successSlips[0].schoolName}
              </p>
            </div>

            {/* Issued Tokens Grid */}
            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                Assigned Tokens & Venue Schedules:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {successSlips.map((slip) => (
                  <div
                    key={slip.registrationCode}
                    className="p-3.5 rounded-xl border-2 border-orange-300 bg-gradient-to-br from-orange-50/70 to-amber-50/90 flex flex-col justify-between gap-3 shadow-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold text-orange-800 bg-orange-100/80 px-2 py-0.5 rounded">
                          Day {slip.eventDay}
                        </span>
                        <span className="text-[10px] font-mono font-semibold text-slate-500">
                          {slip.registrationCode}
                        </span>
                      </div>

                      <div className="font-black text-sm text-slate-900">
                        {slip.competitionNameTelugu}
                      </div>
                      <div className="text-xs font-bold text-slate-700">
                        {slip.competitionNameEnglish}
                      </div>

                      <div className="text-[11px] font-semibold text-slate-600 pt-1 flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 text-orange-600" />
                        <span>{slip.venueName} &bull; {slip.scheduledTime}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-orange-200/80 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-orange-800 block">TOKEN NUMBER</span>
                        <span className="text-2xl font-black font-mono text-orange-950">
                          {slip.tokenNumber}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handlePrintSingle(slip.competitionCode)}
                        className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-lg text-xs font-bold shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Print this competition slip separately"
                      >
                        <Printer className="h-3.5 w-3.5 text-slate-600" />
                        <span>Print Receipt</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Thermal Receipt Printer Info Banner */}
            <div className="bg-slate-50 border border-slate-300 rounded-xl p-3 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-800 flex items-center justify-center shrink-0">
                  <Printer className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-xs font-black text-slate-900 block">
                    Thermal Bill Receipt Printer Mode
                  </span>
                  <span className="text-[11px] text-slate-600 block">
                    Pre-formatted for POS thermal roll bill paper (80mm / 58mm machine)
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-md border border-emerald-300">
                Receipt Roll Ready
              </span>
            </div>

            {/* Action Buttons: Print All & Enroll Next */}
            <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center gap-2">
              <button
                type="button"
                onClick={handlePrintAll}
                className="w-full sm:flex-1 py-3 bg-[#426C5B] hover:bg-[#325245] text-white rounded-xl font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>
                  Print All Thermal Slips ({successSlips.length} Separate Receipts)
                </span>
              </button>

              <button
                type="button"
                onClick={handleEnrollNext}
                className="w-full sm:flex-1 py-3 bg-orange-700 hover:bg-orange-800 text-white rounded-xl font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>+ Enroll Next Participant (Same School)</span>
              </button>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* Printable Thermal Receipt Slips (Rendered ONLY during print - Exactly N slips for N competitions, 0 extra pages) */}
      <div id="printable-token-slips" className="hidden print:block">
        {slipsToPrint.map((item, idx) => (
          <div key={item.registrationCode || idx} className="token-slip-page">
            <div className="border-2 border-black p-2 bg-white space-y-1.5 text-black">
              {/* Thermal Header */}
              <div className="text-center pb-1 border-b border-black leading-tight">
                <div className="text-[8px] font-black uppercase tracking-wider text-black">
                  AKONDI SIMHACHALAM SERVICES TRUST
                </div>
                <div className="text-sm font-black uppercase tracking-tight my-0.5 text-black">
                  భారతీయ సంస్కృతి ఉత్సవ్ - 2026
                </div>
                <div className="text-[8px] font-bold uppercase tracking-wider text-black">
                  BHARATIYA SAMSKRUTI UTSAV &bull; SPOT ENTRY PASS
                </div>
              </div>

              {/* Big High-Contrast Chest Token Box */}
              <div className="border-2 border-dashed border-black py-1 px-1.5 text-center bg-white">
                <div className="text-[8px] font-black uppercase tracking-widest text-black">
                  CHEST TOKEN NUMBER
                </div>
                <div className="text-3xl font-black tracking-widest my-0.5 font-mono text-black leading-none">
                  {item.tokenNumber}
                </div>
                <div className="text-[8px] font-bold text-black mt-0.5">
                  STAGE CALL PASS &bull; DAY {item.eventDay}
                </div>
              </div>

              {/* Competition Details */}
              <div className="border border-black p-1.5 space-y-0.5 text-[10px] leading-tight bg-white">
                <div>
                  <span className="text-[8px] font-bold uppercase block text-black">COMPETITION:</span>
                  <strong className="text-xs font-black block text-black">
                    {item.competitionNameTelugu}
                  </strong>
                  <span className="font-bold text-[10px] block text-black">
                    {item.competitionNameEnglish} ({item.competitionCode})
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 pt-0.5 border-t border-black text-[9px]">
                  <div>
                    <span className="font-bold block text-black">VENUE:</span>
                    <strong className="font-black text-black">{item.venueName}</strong>
                  </div>
                  <div>
                    <span className="font-bold block text-black">SCHEDULE:</span>
                    <strong className="font-black text-black">Day {item.eventDay} &bull; {item.scheduledTime}</strong>
                  </div>
                </div>
              </div>

              {/* Participant Details */}
              <div className="border border-black p-1.5 space-y-0.5 text-[9px] leading-tight bg-white">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-black">Participant:</span>
                  <strong className="font-black text-[11px] text-right text-black">{item.studentName}</strong>
                </div>
                {item.teamMembers && item.teamMembers.length > 0 && (
                  <div className="pt-0.5 border-t border-dashed border-black text-[8px]">
                    <span className="font-bold block text-black">Team:</span>
                    <span className="font-bold text-black">{item.teamMembers.join(", ")}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="font-bold text-black">Class & Category:</span>
                  <strong className="font-bold text-black">{item.className} ({item.categoryName})</strong>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-bold text-black">School / College:</span>
                  <strong className="font-bold text-right text-black max-w-[170px] truncate">{item.schoolName}</strong>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-bold text-black">Contact Mobile:</span>
                  <strong className="font-mono font-bold text-black">{item.parentPhone}</strong>
                </div>
                <div className="flex justify-between pt-0.5 border-t border-black text-[8px]">
                  <span>Reg ID: <strong className="font-mono text-black">{item.registrationCode}</strong></span>
                  <span>Format: <strong className="text-black">{item.isGroup ? "Group Performance" : "Solo Contestant"}</strong></span>
                </div>
              </div>

              {/* Verification & Tear Footer */}
              <div className="pt-1 text-center text-[8px] space-y-0.5 leading-tight">
                <div className="border-t border-black pt-0.5 flex justify-between items-center text-[8px] text-black">
                  <span>Spot Desk Verified</span>
                  <span>Sign: _________________</span>
                </div>
                <div className="text-[7.5px] text-black font-mono tracking-widest pt-0.5">
                  - - - - - - [ TEAR / CUT RECEIPT ] - - - - - -
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
