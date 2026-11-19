"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  Sparkles,
  Building2,
  Calendar,
  MapPin,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  FileSpreadsheet,
  Crown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  TeamAttendanceRecord,
  TeamMemberAttendanceRecord,
  AttendanceStatus,
  AttendanceFilterParams,
} from "@/types/attendance";
import {
  getTeamAttendanceAction,
  markTeamMemberAttendanceAction,
  bulkMarkTeamAttendanceAction,
} from "@/lib/attendance/actions";
import { toast } from "@/lib/toast";

interface TeamAttendanceTableProps {
  initialRecords: TeamAttendanceRecord[];
  initialTotal: number;
  initialCounts: {
    present: number;
    partial: number;
    absent: number;
    notMarked: number;
  };
  competitions: Array<{ id: string; competition_code: string; name_english: string; event_day: number }>;
  venues: Array<{ id: string; venue_name: string }>;
  initialFilters?: {
    event_day?: string;
    competition_id?: string;
  };
}

export function TeamAttendanceTable({
  initialRecords,
  initialTotal,
  initialCounts,
  competitions,
  venues,
  initialFilters,
}: TeamAttendanceTableProps) {
  const [teams, setTeams] = useState<TeamAttendanceRecord[]>(initialRecords);
  const [counts, setCounts] = useState(initialCounts);
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(
    initialRecords.length > 0 ? initialRecords[0].id : null
  );
  const [isPending, startTransition] = useTransition();

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>(initialFilters?.event_day || "ALL");
  const [selectedComp, setSelectedComp] = useState<string>(initialFilters?.competition_id || "ALL");
  const [selectedVenue, setSelectedVenue] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  const fetchFilteredTeams = async (newFilters?: Partial<AttendanceFilterParams>) => {
    startTransition(async () => {
      try {
        const res = await getTeamAttendanceAction({
          search: searchQuery,
          event_day: selectedDay === "ALL" ? "ALL" : Number(selectedDay),
          competition_id: selectedComp,
          venue_id: selectedVenue,
          status: selectedStatus,
          limit: 100,
          ...newFilters,
        });
        setTeams(res.records);
        setCounts({
          present: res.presentCount,
          partial: res.partialCount,
          absent: res.absentCount,
          notMarked: res.notMarkedCount,
        });
      } catch {
        toast.error("Failed to load filtered team attendance");
      }
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFilteredTeams();
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedDay("ALL");
    setSelectedComp("ALL");
    setSelectedVenue("ALL");
    setSelectedStatus("ALL");
    fetchFilteredTeams({
      search: "",
      event_day: "ALL",
      competition_id: "ALL",
      venue_id: "ALL",
      status: "ALL",
    });
  };

  // Toggle individual team member attendance
  const handleToggleMember = async (
    team: TeamAttendanceRecord,
    member: TeamMemberAttendanceRecord,
    targetStatus: AttendanceStatus
  ) => {
    if (member.status === targetStatus) return;

    startTransition(async () => {
      try {
        const res = await markTeamMemberAttendanceAction(
          team.id,
          member.student_id,
          targetStatus
        );
        if (res.success && res.teamRecord) {
          toast.success(`${member.student_name} marked as ${targetStatus}`);
          setTeams((prev) =>
            prev.map((t) => (t.id === team.id ? res.teamRecord! : t))
          );
          recomputeAllCounts();
        } else {
          toast.error(res.error || "Failed to mark member attendance");
        }
      } catch {
        toast.error("Error updating member attendance");
      }
    });
  };

  // Bulk mark all members of a specific team
  const handleBulkTeam = async (
    team: TeamAttendanceRecord,
    targetStatus: AttendanceStatus
  ) => {
    startTransition(async () => {
      try {
        const res = await bulkMarkTeamAttendanceAction(
          team.id,
          targetStatus,
          `Batch marked all ${team.members.length} troupe members as ${targetStatus}`
        );
        if (res.success && res.teamRecord) {
          toast.success(`Marked all members of ${team.team_name} as ${targetStatus}`);
          setTeams((prev) =>
            prev.map((t) => (t.id === team.id ? res.teamRecord! : t))
          );
          recomputeAllCounts();
        } else {
          toast.error(res.error || "Failed to mark team attendance");
        }
      } catch {
        toast.error("Error updating team attendance");
      }
    });
  };

  const recomputeAllCounts = () => {
    // Re-query from server in background to keep counts exact
    setTimeout(() => {
      fetchFilteredTeams();
    }, 100);
  };

  const toggleExpand = (teamId: string) => {
    setExpandedTeamId(expandedTeamId === teamId ? null : teamId);
  };

  const troupeTurnout =
    teams.length > 0
      ? Math.round(((counts.present + counts.partial * 0.5) / teams.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <Users className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Group & Team Attendance</h1>
            </div>
            <p className="text-xs text-slate-500">
              Two-level attendance management: track troupe-level summary presence as well as individual member check-ins.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/attendance">
              <Button variant="outline" size="sm" className="text-xs">
                &larr; Attendance Home
              </Button>
            </Link>
            <Link href="/attendance/students">
              <Button variant="outline" size="sm" className="text-xs">
                Student Desk
              </Button>
            </Link>
            <Link href="/attendance/reports">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white text-xs">
                <FileSpreadsheet className="h-3.5 w-3.5 mr-1" />
                Team Reports
              </Button>
            </Link>
          </div>
        </div>

        {/* Live Metrics Summary Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Troupes</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{teams.length}</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase">Fully Present</span>
            <p className="text-xl font-bold text-emerald-900 mt-0.5">{counts.present}</p>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200/80">
            <span className="text-[11px] font-semibold text-amber-700 uppercase">Partially Present</span>
            <p className="text-xl font-bold text-amber-900 mt-0.5">{counts.partial}</p>
          </div>
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200/80">
            <span className="text-[11px] font-semibold text-rose-700 uppercase">Fully Absent</span>
            <p className="text-xl font-bold text-rose-900 mt-0.5">{counts.absent}</p>
          </div>
          <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200/80">
            <span className="text-[11px] font-semibold text-indigo-700 uppercase">Troupe Turnout</span>
            <p className="text-xl font-bold text-indigo-900 mt-0.5">{troupeTurnout}%</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                type="text"
                placeholder="Search by troupe name, team code (e.g. TEAM-2026-00001), institution, or competition..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs"
              />
            </div>
            <Button type="submit" size="sm" className="bg-slate-900 text-white text-xs shrink-0">
              <Search className="h-3.5 w-3.5 mr-1" />
              Search
            </Button>
          </form>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-1">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Event Day</label>
              <select
                value={selectedDay}
                onChange={(e) => {
                  setSelectedDay(e.target.value);
                  fetchFilteredTeams({ event_day: e.target.value === "ALL" ? "ALL" : Number(e.target.value) });
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Days</option>
                <option value="1">Day 1</option>
                <option value="2">Day 2</option>
                <option value="3">Day 3</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Competition</label>
              <select
                value={selectedComp}
                onChange={(e) => {
                  setSelectedComp(e.target.value);
                  fetchFilteredTeams({ competition_id: e.target.value });
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Competitions</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.competition_code}>
                    {c.competition_code} - {c.name_english}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Venue</label>
              <select
                value={selectedVenue}
                onChange={(e) => {
                  setSelectedVenue(e.target.value);
                  fetchFilteredTeams({ venue_id: e.target.value });
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Venues</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.venue_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Summary Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  fetchFilteredTeams({ status: e.target.value });
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="PRESENT">Fully Present</option>
                <option value="PARTIALLY_PRESENT">Partially Present</option>
                <option value="ABSENT">Fully Absent</option>
                <option value="NOT_MARKED">Not Marked</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="w-full text-xs text-slate-600 hover:text-slate-900 border-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                Reset Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Team Cards / Accordions */}
      <div className="space-y-4">
        {teams.length === 0 ? (
          <Card className="border-slate-200">
            <CardContent className="py-12 text-center text-slate-400">
              <Users className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              <p className="font-medium text-slate-600">No group teams found matching the selected criteria.</p>
            </CardContent>
          </Card>
        ) : (
          teams.map((team) => {
            const isExpanded = expandedTeamId === team.id;
            return (
              <Card
                key={team.id}
                className={`border transition-all overflow-hidden ${
                  isExpanded ? "border-blue-400 shadow-md ring-1 ring-blue-400/30" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                {/* Team Header Row */}
                <div
                  onClick={() => toggleExpand(team.id)}
                  className="p-4 bg-white hover:bg-slate-50/70 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-start md:items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold shrink-0">
                      <Users className="h-5 w-5" />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{team.team_name}</span>
                        <Badge variant="outline" className="font-mono text-[10px] bg-slate-50 text-slate-700">
                          {team.team_code}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span className="font-medium text-slate-800">{team.institution_name}</span>
                        <span>•</span>
                        <span className="text-blue-900 font-medium">{team.competition_name_english}</span>
                        <span>•</span>
                        <span className="text-slate-500 font-mono">{team.schedule_code} ({team.venue_name})</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                    {/* Summary Badge */}
                    <div>
                      {team.summary_status === "PRESENT" ? (
                        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-xs px-2.5 py-0.5">
                          <CheckCircle2 className="h-3 w-3 mr-1 text-emerald-600" />
                          FULLY PRESENT ({team.present_members}/{team.total_members})
                        </Badge>
                      ) : team.summary_status === "PARTIALLY_PRESENT" ? (
                        <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-xs px-2.5 py-0.5">
                          <Clock className="h-3 w-3 mr-1 text-amber-600" />
                          PARTIALLY PRESENT ({team.present_members}/{team.total_members})
                        </Badge>
                      ) : team.summary_status === "ABSENT" ? (
                        <Badge className="bg-rose-100 text-rose-800 border-rose-300 text-xs px-2.5 py-0.5">
                          <XCircle className="h-3 w-3 mr-1 text-rose-600" />
                          FULLY ABSENT (0/{team.total_members})
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-slate-100 text-slate-600 text-xs px-2.5 py-0.5">
                          NOT MARKED (0/{team.total_members})
                        </Badge>
                      )}
                    </div>

                    {/* Expand/Collapse Toggle */}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-xs text-slate-500 hover:text-slate-900"
                    >
                      {isExpanded ? (
                        <span className="flex items-center gap-1 font-semibold text-blue-700">
                          Hide Troupe <ChevronUp className="h-4 w-4" />
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          View & Mark Members ({team.members.length}) <ChevronDown className="h-4 w-4" />
                        </span>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Expanded Troupe Roster & Member Check-in Panel */}
                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/60 p-4 space-y-4">
                    {/* Team Bulk Action Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <span>Troupe Roster ({team.members.length} Registered Members)</span>
                          <span className="text-slate-400">•</span>
                          <span className="text-emerald-700 font-semibold">{team.present_members} Present</span>
                          <span className="text-slate-400">•</span>
                          <span className="text-rose-700 font-semibold">{team.absent_members} Absent</span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Toggle individual members below or apply bulk action to the entire troupe troupe.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleBulkTeam(team, "PRESENT")}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-7 px-2.5"
                        >
                          <Check className="h-3 w-3 mr-1" />
                          Mark All Present
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleBulkTeam(team, "ABSENT")}
                          className="bg-rose-600 hover:bg-rose-700 text-white text-xs h-7 px-2.5"
                        >
                          <X className="h-3 w-3 mr-1" />
                          Mark All Absent
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleBulkTeam(team, "NOT_MARKED")}
                          className="text-slate-600 hover:bg-slate-100 text-xs h-7 px-2.5 border-slate-300"
                        >
                          Reset Troupe
                        </Button>
                      </div>
                    </div>

                    {/* Member Roll Call Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {team.members.map((member) => (
                        <div
                          key={member.id}
                          className="p-3 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-900 text-xs">
                                {member.student_name}
                              </span>
                              {member.member_role === "LEADER" && (
                                <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[9px] px-1 py-0 gap-0.5">
                                  <Crown className="h-2.5 w-2.5 text-amber-600" />
                                  Leader
                                </Badge>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                              <span className="font-mono text-slate-700">{member.student_code}</span>
                              <span>•</span>
                              <span>{member.class_name}</span>
                              <span>•</span>
                              <span>Ph: {member.parent_phone}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              size="sm"
                              variant={member.status === "PRESENT" ? "default" : "outline"}
                              onClick={() => handleToggleMember(team, member, "PRESENT")}
                              className={`h-7 px-2 text-[11px] font-semibold ${
                                member.status === "PRESENT"
                                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                                  : "text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                              }`}
                            >
                              <Check className="h-3 w-3 mr-0.5" />
                              Present
                            </Button>

                            <Button
                              size="sm"
                              variant={member.status === "ABSENT" ? "default" : "outline"}
                              onClick={() => handleToggleMember(team, member, "ABSENT")}
                              className={`h-7 px-2 text-[11px] font-semibold ${
                                member.status === "ABSENT"
                                  ? "bg-rose-600 hover:bg-rose-700 text-white"
                                  : "text-rose-700 border-rose-300 hover:bg-rose-50"
                              }`}
                            >
                              <X className="h-3 w-3 mr-0.5" />
                              Absent
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
