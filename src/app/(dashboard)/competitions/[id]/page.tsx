"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Trophy,
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Edit,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Building,
  GraduationCap,
  ShieldCheck,
  FileSpreadsheet,
  Plus,
  Layers,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getCompetitionByIdAction,
  assignCompetitionVenueAction,
  getVenuesAction,
} from "@/lib/competitions/actions";
import { getSchedulesAction } from "@/lib/schedules/actions";
import { Competition, Venue } from "@/types/competition";
import { CompetitionSchedule } from "@/types/schedule";
import { CATEGORY_CLASSES_MAP } from "@/lib/competitions/store";
import { StudentCategoryName } from "@/types/student";

const ALL_CATEGORIES: StudentCategoryName[] = [
  "Sub Juniors",
  "Juniors - 1",
  "Juniors - 2",
  "Seniors",
  "Super Seniors",
];

export default function CompetitionDossierPage() {
  const params = useParams();
  const competitionId = params?.id as string;

  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [coordinators, setCoordinators] = useState<any[]>([]);
  const [availableVenues, setAvailableVenues] = useState<Venue[]>([]);

  // Venue assignment modal/state
  const [selectedVenueId, setSelectedVenueId] = useState<string>("");
  const [isAssigningVenue, setIsAssigningVenue] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [competitionSchedules, setCompetitionSchedules] = useState<CompetitionSchedule[]>([]);
  const [activeTab, setActiveTab] = useState<
    "PARTICIPANTS" | "TEAMS" | "COORDINATORS" | "SESSIONS" | "AUDIT"
  >("PARTICIPANTS");

  const loadData = () => {
    if (!competitionId) return;
    startTransition(async () => {
      const [res, schedRes] = await Promise.all([
        getCompetitionByIdAction(competitionId),
        getSchedulesAction({ competition_id: competitionId }),
      ]);
      setLoading(false);
      if (res.success && "competition" in res && res.competition) {
        setCompetition(res.competition);
        setRegistrations(res.registrations || []);
        setTeams(res.teams || []);
        setCoordinators(res.coordinators || []);
        setSelectedVenueId(res.competition.venue_id || "");
      }
      if (schedRes.success && schedRes.schedules) {
        setCompetitionSchedules(schedRes.schedules);
      }
    });
  };

  useEffect(() => {
    loadData();
    getVenuesAction().then((vRes) => {
      if (vRes.success && vRes.venues) {
        setAvailableVenues(vRes.venues);
      }
    });
  }, [competitionId]);

  const handleSaveVenueAssignment = async () => {
    if (!competition) return;
    const vId = selectedVenueId ? selectedVenueId : null;
    const res = await assignCompetitionVenueAction(competition.id, vId);
    if (res.success) {
      setActionMessage({
        type: "success",
        text: vId
          ? "Custom venue successfully linked to this competition."
          : "Venue assignment removed.",
      });
      setIsAssigningVenue(false);
      loadData();
      setTimeout(() => setActionMessage(null), 4000);
    } else {
      setActionMessage({
        type: "error",
        text: res.error || "Failed to assign venue.",
      });
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-xs text-ink-secondary">
        <Trophy className="h-8 w-8 mx-auto mb-2 text-[#829B91]/50 animate-pulse" />
        Loading competition dossier...
      </div>
    );
  }

  if (!competition) {
    return (
      <div className="py-16 text-center text-xs text-ink-secondary">
        <AlertCircle className="h-8 w-8 mx-auto mb-2 text-red-500" />
        <h2 className="text-base font-bold text-ink-primary">Competition Record Not Found</h2>
        <p className="mt-1">The requested competition ID does not exist in the catalog.</p>
        <Link href="/competitions" className="mt-4 inline-block">
          <Button size="sm" variant="outline" className="text-xs">
            Return to Competitions Directory
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Action Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <Link
              href="/competitions"
              className="text-xs text-ink-secondary hover:text-[#426C5B] flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="h-3 w-3" />
              All Competitions
            </Link>
            <span className="text-ink-secondary text-xs">•</span>
            <Link
              href={`/competitions/day-${competition.event_day}`}
              className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200"
            >
              Day {competition.event_day} Track
            </Link>
            <span className="text-ink-secondary text-xs">•</span>
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-soft-green/60 text-[#426C5B] border border-[#829B91]/30">
              {competition.competition_code}
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-ink-primary flex items-center gap-2 flex-wrap">
            <Trophy className="h-6 w-6 text-[#426C5B]" />
            <span>{competition.name_english}</span>
            <span className="text-lg font-medium text-[#426C5B] font-sans">
              ({competition.name_telugu})
            </span>
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Event Date: <span className="font-semibold text-ink-primary">{competition.event_date}</span> ·
            Format: <span className="font-semibold text-ink-primary">{competition.participation_format}</span> ·
            Status: <span className="font-semibold text-green-700">{competition.status}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link href={`/competitions/${competition.id}/edit`}>
            <Button variant="outline" size="sm" className="text-xs h-9 border-border">
              <Edit className="mr-1.5 h-3.5 w-3.5 text-ink-secondary" />
              Edit Competition
            </Button>
          </Link>
          <Link href="/registrations/individual">
            <Button
              size="sm"
              className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-9 shadow-xs"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Register Participant
            </Button>
          </Link>
        </div>
      </div>

      {/* Notification Banner */}
      {actionMessage && (
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-center gap-2 ${
            actionMessage.type === "success"
              ? "bg-[#F0F8F4] border-[#829B91]/40 text-[#2D5A46]"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {actionMessage.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#426C5B]" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Overview Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Card 1: Registrations Summary */}
        <div className="bg-white p-4 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-xs mb-1">
            <span>Total Registrations</span>
            <Users className="h-4 w-4 text-[#426C5B]" />
          </div>
          <div className="text-2xl font-bold text-ink-primary">
            {competition.registrations_count || 0}
          </div>
          <div className="text-[11px] text-ink-secondary mt-1">
            {competition.students_count || 0} Total Enrolled Students
          </div>
        </div>

        {/* Card 2: Teams Summary (if group) */}
        <div className="bg-white p-4 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-xs mb-1">
            <span>Registered Teams</span>
            <Layers className="h-4 w-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-purple-700">
            {competition.teams_count || 0}
          </div>
          <div className="text-[11px] text-ink-secondary mt-1">
            {competition.participation_format === "INDIVIDUAL" ? "Individual Only Contest" : "Group Entry Track"}
          </div>
        </div>

        {/* Card 3: Assigned Coordinators */}
        <div className="bg-white p-4 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-xs mb-1">
            <span>Teacher Coordinators</span>
            <GraduationCap className="h-4 w-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-blue-700">
            {competition.coordinators_count || 0}
          </div>
          <div className="text-[11px] text-ink-secondary mt-1">
            Assigned from Master Directory
          </div>
        </div>

        {/* Card 4: Event Day Track */}
        <div className="bg-white p-4 rounded-xl border border-border shadow-xs">
          <div className="flex items-center justify-between text-ink-secondary text-xs mb-1">
            <span>Event Day Track</span>
            <Calendar className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-700">
            Day {competition.event_day}
          </div>
          <div className="text-[11px] text-ink-secondary mt-1">
            {competition.event_date}
          </div>
        </div>
      </div>

      {/* Middle Two-Column Section: Details & Custom Venue Assignment */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Details & Eligibility */}
        <div className="lg:col-span-2 space-y-6">
          {/* Detailed Description Card */}
          <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-[#426C5B]" />
              Official Competition Guidelines & Scope
            </h2>
            <p className="text-xs text-ink-primary leading-relaxed">
              {competition.description || "No specific guidelines provided for this competition."}
            </p>
          </div>

          {/* Category & Class Eligibility Card */}
          <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#426C5B]" />
                Student Category & Grade Eligibility Matrix
              </h2>
              <Link
                href="/competitions/eligibility"
                className="text-xs text-[#426C5B] hover:underline flex items-center gap-1"
              >
                Full Matrix
                <ChevronRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {ALL_CATEGORIES.map((cat) => {
                const isEligible = competition.eligible_categories.includes(cat);
                const classes = CATEGORY_CLASSES_MAP[cat] || [];
                return (
                  <div
                    key={cat}
                    className={`p-3 rounded-lg border transition-all ${
                      isEligible
                        ? "border-[#829B91] bg-[#F5F8F6]"
                        : "border-border bg-gray-50/60 opacity-60"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-xs text-ink-primary">
                        {cat}
                      </span>
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${
                          isEligible
                            ? "bg-[#426C5B] text-white"
                            : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {isEligible ? "ELIGIBLE" : "NOT ELIGIBLE"}
                      </span>
                    </div>
                    <div className="text-[10px] text-ink-secondary">
                      {classes.join(", ")}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column (1 Col): Custom Venue Assignment */}
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#426C5B]" />
                Custom Venue Assignment
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsAssigningVenue(!isAssigningVenue)}
                className="h-7 text-xs text-[#426C5B] hover:bg-soft-green/50 px-2"
              >
                {isAssigningVenue ? "Close" : competition.venue_name ? "Change Venue" : "Assign Venue"}
              </Button>
            </div>

            {/* If Assigning Venue Inline Drawer */}
            {isAssigningVenue ? (
              <div className="p-4 rounded-xl border border-[#829B91]/40 bg-[#F9FAF9] space-y-3">
                <div className="text-xs font-semibold text-ink-primary">
                  Select Custom Venue
                </div>

                {availableVenues.length === 0 ? (
                  <div className="text-xs text-amber-800 bg-amber-50 p-3 rounded border border-amber-200 space-y-2">
                    <p className="font-medium">No venues created yet. Add a venue to continue.</p>
                    <Link href="/competitions/venues/new">
                      <Button size="sm" className="bg-[#426C5B] text-white text-xs h-7">
                        <Plus className="h-3 w-3 mr-1" />
                        Create Venue Now
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <>
                    <select
                      value={selectedVenueId}
                      onChange={(e) => setSelectedVenueId(e.target.value)}
                      className="w-full h-9 text-xs rounded-md border border-border bg-white px-2.5 text-ink-primary"
                    >
                      <option value="">-- No Venue (Unassign) --</option>
                      {availableVenues.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.venue_name} ({v.venue_code}) — {v.venue_type}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsAssigningVenue(false)}
                        className="text-xs h-8 border-border"
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleSaveVenueAssignment}
                        className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-8"
                      >
                        Save Assignment
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ) : competition.venue_name ? (
              <div className="p-4 rounded-xl border border-[#829B91]/30 bg-soft-green/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#426C5B] px-2 py-0.5 rounded bg-white border border-[#829B91]/30">
                    {competition.venue_code}
                  </span>
                  <span className="text-[10px] font-semibold uppercase text-[#2D5A46]">
                    Assigned
                  </span>
                </div>
                <div className="text-sm font-bold text-ink-primary">
                  {competition.venue_name}
                </div>
                <div className="text-xs text-ink-secondary flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#426C5B]" />
                  <span>Physical Stage Assigned for Day {competition.event_day}</span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed border-border text-center space-y-2">
                <MapPin className="h-6 w-6 mx-auto text-ink-secondary/50" />
                <div className="text-xs font-semibold text-ink-primary">
                  No Custom Venue Assigned
                </div>
                <p className="text-[11px] text-ink-secondary">
                  Competitions are scheduled into custom physical venues configured by administrators.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsAssigningVenue(true)}
                  className="text-xs h-8 border-[#829B91]/40 text-[#426C5B] hover:bg-soft-green/40"
                >
                  <MapPin className="h-3 w-3 mr-1" />
                  Assign Venue Now
                </Button>
              </div>
            )}

            <div className="pt-2 border-t border-border flex items-center justify-between text-[11px] text-ink-secondary">
              <span>Looking for custom venue setup?</span>
              <Link href="/competitions/venues" className="text-[#426C5B] hover:underline font-medium">
                Venue Directory
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Tabs: Registered Participants, Teams, Coordinators */}
      <div className="bg-white rounded-xl border border-border shadow-xs overflow-hidden">
        {/* Tab Headers */}
        <div className="flex items-center border-b border-border px-4 pt-3 gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab("PARTICIPANTS")}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "PARTICIPANTS"
                ? "border-[#426C5B] text-[#426C5B] font-semibold"
                : "border-transparent text-ink-secondary hover:text-ink-primary"
            }`}
          >
            Registered Participants ({registrations.length})
          </button>
          <button
            onClick={() => setActiveTab("TEAMS")}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "TEAMS"
                ? "border-[#426C5B] text-[#426C5B] font-semibold"
                : "border-transparent text-ink-secondary hover:text-ink-primary"
            }`}
          >
            Registered Teams ({teams.length})
          </button>
          <button
            onClick={() => setActiveTab("COORDINATORS")}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "COORDINATORS"
                ? "border-[#426C5B] text-[#426C5B] font-semibold"
                : "border-transparent text-ink-secondary hover:text-ink-primary"
            }`}
          >
            Assigned Coordinators ({coordinators.length})
          </button>
          <button
            onClick={() => setActiveTab("SESSIONS")}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "SESSIONS"
                ? "border-[#426C5B] text-[#426C5B] font-semibold"
                : "border-transparent text-ink-secondary hover:text-ink-primary"
            }`}
          >
            Scheduled Sessions ({competitionSchedules.length})
          </button>
        </div>

        {/* Tab 1: Participants Content */}
        {activeTab === "PARTICIPANTS" && (
          <div className="overflow-x-auto">
            {registrations.length === 0 ? (
              <div className="py-12 text-center text-ink-secondary text-xs">
                <Users className="h-8 w-8 mx-auto mb-2 text-[#829B91]/50" />
                <p className="font-medium text-ink-primary">No participants registered yet for this competition.</p>
                <Link href="/registrations/individual" className="mt-2 inline-block">
                  <Button size="sm" variant="outline" className="text-xs h-8">
                    Register a Student Now
                  </Button>
                </Link>
              </div>
            ) : (
              <table className="w-full text-left text-xs text-ink-primary border-collapse">
                <thead>
                  <tr className="border-b border-border bg-[#F5F7F6] text-ink-secondary font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Reg Code</th>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Institution & Branch</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Reg Type</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {registrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-[#F9FAF9] transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-[#426C5B]">
                        {reg.registration_code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-ink-primary">
                          {reg.student_name}
                        </div>
                        <div className="text-[10px] text-ink-secondary font-mono">
                          {reg.student_code}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-ink-primary text-xs">
                          {reg.institution_name}
                        </div>
                        {reg.branch_name && (
                          <div className="text-[10px] text-ink-secondary">
                            Branch: {reg.branch_name}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-soft-green/60 text-[#2D5A46] border border-[#829B91]/30">
                          {reg.category_name}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-ink-secondary">
                        {reg.registration_type} · {reg.participation_type}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {reg.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Tab 2: Teams Content */}
        {activeTab === "TEAMS" && (
          <div className="overflow-x-auto">
            {teams.length === 0 ? (
              <div className="py-12 text-center text-ink-secondary text-xs">
                <Layers className="h-8 w-8 mx-auto mb-2 text-[#829B91]/50" />
                <p className="font-medium text-ink-primary">No group teams registered for this competition.</p>
                {competition.participation_format !== "INDIVIDUAL" && (
                  <Link href="/registrations/group" className="mt-2 inline-block">
                    <Button size="sm" variant="outline" className="text-xs h-8">
                      Register a Group Team
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <table className="w-full text-left text-xs text-ink-primary border-collapse">
                <thead>
                  <tr className="border-b border-border bg-[#F5F7F6] text-ink-secondary font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Team Code</th>
                    <th className="py-3 px-4">Team Name</th>
                    <th className="py-3 px-4">Institution</th>
                    <th className="py-3 px-4 text-center">Members</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {teams.map((tm) => (
                    <tr key={tm.id} className="hover:bg-[#F9FAF9] transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-[#426C5B]">
                        {tm.team_code}
                      </td>
                      <td className="py-3 px-4 font-semibold text-ink-primary">
                        {tm.team_name}
                      </td>
                      <td className="py-3 px-4 text-ink-primary">
                        {tm.institution_name}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-ink-primary">
                        {tm.member_count}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-soft-green/60 text-[#2D5A46] border border-[#829B91]/30">
                          {tm.category_name}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          CONFIRMED
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Tab 3: Coordinators Content */}
        {activeTab === "COORDINATORS" && (
          <div className="overflow-x-auto">
            {coordinators.length === 0 ? (
              <div className="py-12 text-center text-ink-secondary text-xs">
                <GraduationCap className="h-8 w-8 mx-auto mb-2 text-[#829B91]/50" />
                <p className="font-medium text-ink-primary">No teacher coordinators assigned to this competition yet.</p>
                <Link href="/teachers/assignments" className="mt-2 inline-block">
                  <Button size="sm" variant="outline" className="text-xs h-8">
                    Assign Coordinators via Teacher Management
                  </Button>
                </Link>
              </div>
            ) : (
              <table className="w-full text-left text-xs text-ink-primary border-collapse">
                <thead>
                  <tr className="border-b border-border bg-[#F5F7F6] text-ink-secondary font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Teacher ID</th>
                    <th className="py-3 px-4">Teacher Name</th>
                    <th className="py-3 px-4">Designation</th>
                    <th className="py-3 px-4">Institution</th>
                    <th className="py-3 px-4">Assignment Role</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {coordinators.map((coord) => (
                    <tr key={coord.id} className="hover:bg-[#F9FAF9] transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-[#426C5B]">
                        {coord.teacher_code}
                      </td>
                      <td className="py-3 px-4 font-semibold text-ink-primary">
                        <Link href={`/teachers/${coord.teacher_id}`} className="hover:underline">
                          {coord.teacher_name}
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-ink-secondary">
                        {coord.designation}
                      </td>
                      <td className="py-3 px-4 text-ink-primary">
                        {coord.institution_name}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                          {coord.assignment_type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          ACTIVE
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Tab 4: Scheduled Sessions Content */}
        {activeTab === "SESSIONS" && (
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">
                Scheduled competition sessions across custom festival venues
              </span>
              <Link
                href="/event/schedules/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#426C5B] text-white rounded-lg text-xs font-semibold hover:bg-[#35584A]"
              >
                <Plus className="w-3.5 h-3.5" />
                Schedule Another Session
              </Link>
            </div>

            {competitionSchedules.length === 0 ? (
              <div className="py-12 text-center text-ink-secondary text-xs">
                <Clock className="h-8 w-8 mx-auto mb-2 text-[#829B91]/50" />
                <p className="font-medium text-ink-primary">
                  This competition has not been scheduled in any venue yet.
                </p>
                <Link href="/event/schedules/new" className="mt-2 inline-block">
                  <Button size="sm" className="bg-[#426C5B] text-white text-xs h-8">
                    Schedule First Session
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-ink-primary border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-[#F5F7F6] text-ink-secondary font-semibold uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-4">Schedule ID</th>
                      <th className="py-3 px-4">Event Day & Date</th>
                      <th className="py-3 px-4">Custom Venue</th>
                      <th className="py-3 px-4">Timings</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {competitionSchedules.map((sched) => (
                      <tr key={sched.id} className="hover:bg-[#F9FAF9] transition-colors">
                        <td className="py-3 px-4 font-mono font-semibold text-[#426C5B]">
                          {sched.schedule_code}
                        </td>
                        <td className="py-3 px-4">
                          Day {sched.event_day}
                          <span className="block text-[11px] text-ink-secondary">
                            {sched.event_date}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold">{sched.venue_name}</div>
                          <div className="text-[11px] text-ink-secondary font-mono">
                            {sched.venue_code}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono">
                          {sched.start_time} - {sched.end_time}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                            {sched.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <Link
                            href={`/event/schedules/${sched.id}`}
                            className="text-[#426C5B] font-semibold hover:underline"
                          >
                            Details
                          </Link>
                          <Link
                            href={`/event/schedules/${sched.id}/reschedule`}
                            className="text-amber-800 font-semibold hover:underline"
                          >
                            Reschedule
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
