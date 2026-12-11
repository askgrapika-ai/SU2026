"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  Search,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Calendar,
  X,
  Plus,
  Trash2,
  Crown,
  RefreshCw,
  Trophy,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { Competition, Registration, RegistrationType } from "@/types/registration";
import { Student } from "@/types/student";
import {
  getCompetitionsAction,
  createGroupRegistrationAction,
  checkDuplicateRegistrationAction,
} from "@/lib/registrations/actions";
import { getStudentsAction } from "@/lib/students/actions";
import { getInstitutionsAction } from "@/lib/institutions/actions";
import { InstitutionWithBranches } from "@/types/institution";

export default function GroupRegistrationPage() {
  const router = useRouter();

  // Section A: Team & Registration Metadata
  const [teamName, setTeamName] = useState("");
  const [registrationType, setRegistrationType] = useState<RegistrationType>("PRE_REGISTRATION");
  const [eventDay, setEventDay] = useState<number>(1);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string>("");
  const [competitions, setCompetitions] = useState<Competition[]>([]);

  // Section B: Institution Selection
  const [institutions, setInstitutions] = useState<InstitutionWithBranches[]>([]);
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string>("");
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");

  // Section C: Team Members
  const [teamMembers, setTeamMembers] = useState<Student[]>([]);
  const [teamLeaderStudentId, setTeamLeaderStudentId] = useState<string>("");

  // Member Search
  const [searchMemberQuery, setSearchMemberQuery] = useState("");
  const [memberSearchResults, setMemberSearchResults] = useState<Student[]>([]);
  const [searchingMembers, setSearchingMembers] = useState(false);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successRegistration, setSuccessRegistration] = useState<Registration | null>(null);

  // Load competitions & institutions
  useEffect(() => {
    async function loadMeta() {
      const [comps, instRes] = await Promise.all([
        getCompetitionsAction(),
        getInstitutionsAction({ limit: 500 }),
      ]);
      setCompetitions(comps);
      const groupComps = comps.filter(
        (c) => c.participation_format === "GROUP" || c.participation_format === "BOTH"
      );
      if (groupComps.length > 0) {
        setSelectedCompetitionId(groupComps[0].id);
        setEventDay(groupComps[0].event_day);
      }
      const loadedInsts = instRes.institutions || [];
      setInstitutions(loadedInsts);
      if (loadedInsts.length > 0) {
        setSelectedInstitutionId(loadedInsts[0].id);
      }
    }
    loadMeta();
  }, []);

  const activeCompetition = useMemo(() => {
    return competitions.find((c) => c.id === selectedCompetitionId);
  }, [competitions, selectedCompetitionId]);

  const activeInstitution = useMemo(() => {
    return institutions.find((i) => i.id === selectedInstitutionId);
  }, [institutions, selectedInstitutionId]);

  const availableBranches = useMemo(() => {
    return activeInstitution?.branches || [];
  }, [activeInstitution]);

  // When competition changes, update event day
  useEffect(() => {
    if (activeCompetition) {
      setEventDay(activeCompetition.event_day);
    }
  }, [activeCompetition]);

  // When institution changes, clear selected branch and members from previous institution
  const handleInstitutionChange = (newInstId: string) => {
    setSelectedInstitutionId(newInstId);
    setSelectedBranchId("");
    setTeamMembers([]);
    setTeamLeaderStudentId("");
  };

  // Search Members belonging to selected institution
  useEffect(() => {
    if (!searchMemberQuery || searchMemberQuery.trim().length < 2) {
      setMemberSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearchingMembers(true);
      try {
        const res = await getStudentsAction({
          query: searchMemberQuery.trim(),
          institutionId: selectedInstitutionId,
          page: 1,
          limit: 6,
        });

        // Filter out students already in teamMembers
        const existingIds = new Set(teamMembers.map((m) => m.id));
        setMemberSearchResults(res.students.filter((s: Student) => !existingIds.has(s.id)));
      } catch (err) {
        console.error("Member search error", err);
      } finally {
        setSearchingMembers(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchMemberQuery, selectedInstitutionId, teamMembers]);

  // Add Member to Team
  const handleAddMember = (student: Student) => {
    // Check eligibility
    if (activeCompetition && !activeCompetition.eligible_categories.includes(student.category_name)) {
      setErrorMessage(
        `Student "${student.student_name}" is in category ${student.category_name}, which is not eligible for ${activeCompetition.name_english}.`
      );
      return;
    }

    const updated = [...teamMembers, student];
    setTeamMembers(updated);
    if (!teamLeaderStudentId) {
      setTeamLeaderStudentId(student.id); // First member becomes default leader
    }
    setSearchMemberQuery("");
    setMemberSearchResults([]);
    setErrorMessage(null);
  };

  // Remove Member from Team
  const handleRemoveMember = (studentId: string) => {
    const updated = teamMembers.filter((m) => m.id !== studentId);
    setTeamMembers(updated);
    if (teamLeaderStudentId === studentId) {
      setTeamLeaderStudentId(updated.length > 0 ? updated[0].id : "");
    }
  };

  // Submit Group Registration
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!teamName.trim()) {
      setErrorMessage("Please enter a Team Name.");
      return;
    }
    if (!activeCompetition) {
      setErrorMessage("Please select a competition.");
      return;
    }
    if (!selectedInstitutionId) {
      setErrorMessage("Please select an institution.");
      return;
    }
    if (teamMembers.length === 0) {
      setErrorMessage("Please add at least one member to the team.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await createGroupRegistrationAction({
        registrationType,
        eventDay,
        competitionId: activeCompetition.id,
        institutionId: selectedInstitutionId,
        branchId: selectedBranchId || null,
        teamName: teamName.trim(),
        teamLeaderStudentId: teamLeaderStudentId || teamMembers[0].id,
        memberStudentIds: teamMembers.map((m) => m.id),
      });

      if (res.success && res.registration) {
        setSuccessRegistration(res.registration);
      } else {
        setErrorMessage(res.error || "Failed to create group registration.");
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
          <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Group / Team Registration
            </h1>
            <p className="text-sm text-slate-500">
              Enroll cultural squads, drama troupes, quiz teams, and dance groups. One Registration ID per team; all members retain their permanent Student IDs.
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
                  Team Registration Confirmed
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
                View Team Dossier
              </Link>
              <button
                onClick={() => {
                  setSuccessRegistration(null);
                  setTeamMembers([]);
                  setTeamName("");
                }}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800"
              >
                Register Another Team
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-emerald-200 text-xs">
            <div>
              <span className="text-emerald-700 font-semibold block">Team Name:</span>
              <strong className="text-slate-900 text-sm">
                {successRegistration.team?.team_name}
              </strong>
            </div>
            <div>
              <span className="text-emerald-700 font-semibold block">Competition:</span>
              <strong className="text-slate-900">
                {successRegistration.competition_name_english}
              </strong>
            </div>
            <div>
              <span className="text-emerald-700 font-semibold block">Institution:</span>
              <span className="text-slate-800">{successRegistration.institution_name}</span>
            </div>
            <div>
              <span className="text-emerald-700 font-semibold block">Team Roster:</span>
              <span className="text-slate-800 font-bold">
                {successRegistration.team?.member_count} Members Enrolled
              </span>
            </div>
          </div>
        </div>
      )}

      {/* FORM */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION A: TEAM & REGISTRATION DETAILS */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-indigo-700">
            <Trophy className="h-5 w-5" />
            <h2 className="text-base font-bold text-slate-900">
              Section A: Team & Competition Details
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Team Name (Required):
              </label>
              <input
                type="text"
                placeholder="e.g. Sri Krishna Bala Brundam, Natya Tarangini..."
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                required
                className="w-full p-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600"
              />
            </div>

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
                      ? "border-indigo-600 bg-indigo-50 text-indigo-800"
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

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Competition (Group / Squad):
              </label>
              <select
                value={selectedCompetitionId}
                onChange={(e) => setSelectedCompetitionId(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-hidden focus:border-indigo-600"
              >
                {competitions
                  .filter(
                    (c) => c.participation_format === "GROUP" || c.participation_format === "BOTH"
                  )
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.competition_code}: {c.name_english} ({c.name_telugu})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Event Day:
              </label>
              <select
                value={eventDay}
                onChange={(e) => setEventDay(Number(e.target.value))}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-hidden focus:border-indigo-600"
              >
                <option value="1">Day 1 — 17 Dec 2026 (Thursday)</option>
                <option value="2">Day 2 — 18 Dec 2026 (Friday)</option>
                <option value="3">Day 3 — 19 Dec 2026 (Saturday)</option>
              </select>
            </div>
          </div>
        </div>

        {/* SECTION B: INSTITUTION SELECTION */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-indigo-700">
            <Building2 className="h-5 w-5" />
            <h2 className="text-base font-bold text-slate-900">
              Section B: Institution Affiliation
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Representing Institution:
              </label>
              <select
                value={selectedInstitutionId}
                onChange={(e) => handleInstitutionChange(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-hidden focus:border-indigo-600"
              >
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.institution_name} ({inst.institution_type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Campus Branch (Optional):
              </label>
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                disabled={availableBranches.length === 0}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-hidden focus:border-indigo-600 disabled:opacity-50"
              >
                <option value="">
                  {availableBranches.length === 0 ? "Main Campus / No Branches" : "All Branches / Select Branch"}
                </option>
                {availableBranches.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.branch_name} ({br.branch_code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            * All team members must belong to the selected institution. You may select students from any branch under this institution.
          </p>
        </div>

        {/* SECTION C: TEAM MEMBERS SELECTION & ROSTER */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 text-indigo-700">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              <h2 className="text-base font-bold text-slate-900">
                Section C: Team Members Roster ({teamMembers.length} Members)
              </h2>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Zero Size Limit (Unlimited Members Supported)
            </span>
          </div>

          {/* Member Search input */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder={`Search student from ${activeInstitution?.institution_name || "selected institution"} to add...`}
              value={searchMemberQuery}
              onChange={(e) => setSearchMemberQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600"
            />
            {searchingMembers && (
              <RefreshCw className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-600 animate-spin" />
            )}
          </div>

          {/* Member Search Results */}
          {memberSearchResults.length > 0 && (
            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white shadow-md max-h-48 overflow-y-auto">
              {memberSearchResults.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleAddMember(st)}
                  className="w-full p-3 text-left hover:bg-indigo-50/70 transition-colors flex items-center justify-between gap-3"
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
                      Class: {st.class_name} • Category: {st.category_name}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-indigo-600">+ Add to Squad</span>
                </button>
              ))}
            </div>
          )}

          {/* Current Roster Table */}
          {teamMembers.length === 0 ? (
            <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl">
              <Users className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">No members added yet</p>
              <p className="text-xs text-slate-400 mt-1">
                Search students from the institution above to assemble this team squad.
              </p>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600 uppercase border-b">
                  <tr>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Student Name</th>
                    <th className="py-2.5 px-3">Student ID</th>
                    <th className="py-2.5 px-3">Class</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teamMembers.map((m) => {
                    const isLeader = teamLeaderStudentId === m.id;
                    return (
                      <tr key={m.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => setTeamLeaderStudentId(m.id)}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold transition-all ${
                              isLeader
                                ? "bg-amber-100 text-amber-800 border border-amber-300"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                          >
                            <Crown className={`h-3 w-3 ${isLeader ? "fill-amber-600" : ""}`} />
                            {isLeader ? "Leader" : "Set Leader"}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">
                          {m.student_name}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs text-slate-500">
                          {m.student_code}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{m.class_name}</td>
                        <td className="py-2.5 px-3 text-slate-600">{m.category_name}</td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(m.id)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Error Notification */}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-xs text-rose-800 rounded-lg">
            {errorMessage}
          </div>
        )}

        {/* SUBMIT BUTTON */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Submit Team Registration ({teamMembers.length} Members)
            </h3>
            <p className="text-xs text-slate-500">
              Generates a single shared Registration ID (`REG-2026-XXXXX`) and Team Code (`TEAM-2026-XXXXX`).
            </p>
          </div>

          <button
            type="submit"
            disabled={teamMembers.length === 0 || !teamName.trim() || isSubmitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-md transition-all shrink-0"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Registering Team...
              </>
            ) : (
              <>
                <Users className="h-4 w-4" />
                Submit Group Registration
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
