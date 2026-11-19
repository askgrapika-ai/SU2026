"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  UserCheck,
  Users,
  GraduationCap,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  FileSpreadsheet,
  History,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AttendanceDashboardStats, AttendanceAuditRecord } from "@/types/attendance";
import { getAttendanceStatsAction, getAttendanceHistoryAction } from "@/lib/attendance/actions";
import { toast } from "@/lib/toast";

interface AttendanceDashboardProps {
  initialStats: AttendanceDashboardStats;
  initialHistory: AttendanceAuditRecord[];
  allCompetitions: Array<{ id: string; competition_code: string; name_english: string; event_day: number }>;
  allSchedules: Array<{ id: string; schedule_code: string; competition_code: string; venue_name: string; event_day: number; start_time: string }>;
}

export function AttendanceDashboard({
  initialStats,
  initialHistory,
  allCompetitions,
  allSchedules,
}: AttendanceDashboardProps) {
  const [stats, setStats] = useState<AttendanceDashboardStats>(initialStats);
  const [history, setHistory] = useState<AttendanceAuditRecord[]>(initialHistory);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [selectedCompCode, setSelectedCompCode] = useState<string>("");
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Filter competitions by selected day
  const filteredComps = allCompetitions.filter((c) => c.event_day === selectedDay);

  // Filter schedules by selected competition or day
  const filteredSchedules = allSchedules.filter((s) => {
    if (selectedCompCode) {
      return s.competition_code === selectedCompCode;
    }
    return s.event_day === selectedDay;
  });

  const refreshStats = async () => {
    setIsRefreshing(true);
    try {
      const updated = await getAttendanceStatsAction({ event_day: selectedDay });
      const updatedHist = await getAttendanceHistoryAction({ limit: 6 });
      setStats(updated);
      setHistory(updatedHist);
      toast.success("Attendance metrics refreshed successfully");
    } catch {
      toast.error("Failed to refresh statistics");
    } finally {
      setIsRefreshing(false);
    }
  };

  const selectedComp = allCompetitions.find((c) => c.competition_code === selectedCompCode);
  const selectedSchedule = allSchedules.find((s) => s.id === selectedScheduleId);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 p-6 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              <span>Phase 10: Attendance Management Console</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              భారతీయ సంస్కృతి ఉత్సవ్ - 2026 Roll Call & Attendance
            </h1>
            <p className="text-amber-100 text-sm max-w-2xl">
              Real-time on-ground roll-call verification for individual students, group singing & dance troupes, and faculty duty rosters across all 3 festival days.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={refreshStats}
              disabled={isRefreshing}
              className="bg-white/10 hover:bg-white/20 text-white border-white/30 backdrop-blur-sm"
            >
              <RotateCcw className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
              Sync Real-time
            </Button>
            <Link href="/attendance/reports">
              <Button size="sm" className="bg-white text-orange-900 hover:bg-amber-50 shadow-md font-semibold">
                <FileSpreadsheet className="h-4 w-4 mr-2 text-orange-700" />
                Attendance Reports
              </Button>
            </Link>
          </div>
        </div>

        {/* Decorative corner glow */}
        <div className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
      </div>

      {/* 8 Calculated Metrics KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Metric 1: Overall Turnout */}
        <Card className="border-amber-200 shadow-sm bg-gradient-to-br from-white to-amber-50/40">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-900 uppercase tracking-wider">Overall Turnout</span>
              <div className="h-8 w-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{stats.overall_attendance_percentage}%</span>
              <span className="text-xs text-slate-500">of registered</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-600 rounded-full transition-all duration-500"
                style={{ width: `${stats.overall_attendance_percentage}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Metric 2: Students Present */}
        <Card className="border-emerald-200 shadow-sm bg-gradient-to-br from-white to-emerald-50/40">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-900 uppercase tracking-wider">Students Present</span>
              <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{stats.students_present}</span>
              <span className="text-xs text-slate-500">/ {stats.total_registered_students} students</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
              <span>Turnout: {stats.student_turnout_percentage}%</span>
              <span className="text-rose-600">{stats.students_absent} absent</span>
            </div>
          </CardContent>
        </Card>

        {/* Metric 3: Group Teams */}
        <Card className="border-blue-200 shadow-sm bg-gradient-to-br from-white to-blue-50/40">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-900 uppercase tracking-wider">Group Troupes</span>
              <div className="h-8 w-8 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{stats.teams_present}</span>
              <span className="text-xs text-slate-500">/ {stats.total_registered_teams} troupes</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
              <span className="text-amber-700">{stats.teams_partially_present} partial</span>
              <span className="text-rose-600">{stats.teams_absent} absent</span>
            </div>
          </CardContent>
        </Card>

        {/* Metric 4: Faculty On-Duty */}
        <Card className="border-purple-200 shadow-sm bg-gradient-to-br from-white to-purple-50/40">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-purple-900 uppercase tracking-wider">Faculty Duties</span>
              <div className="h-8 w-8 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center">
                <GraduationCap className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{stats.teachers_present}</span>
              <span className="text-xs text-slate-500">/ {stats.total_assigned_teachers} assigned</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
              <span>Duty Turnout: {stats.teacher_turnout_percentage}%</span>
              <span className="text-slate-500">{stats.teachers_not_marked} pending</span>
            </div>
          </CardContent>
        </Card>

        {/* Metric 5: Pending Roll Call */}
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Pending Roll Call</span>
              <div className="h-8 w-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-700">
                {stats.students_not_marked + stats.teams_not_marked}
              </span>
              <span className="text-xs text-slate-500">unmarked participants</span>
            </div>
            <div className="mt-2 text-xs text-slate-500">
              {stats.students_not_marked} individual • {stats.teams_not_marked} teams
            </div>
          </CardContent>
        </Card>

        {/* Metric 6: Confirmed Absentees */}
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Confirmed Absentees</span>
              <div className="h-8 w-8 rounded-lg bg-rose-100 text-rose-800 flex items-center justify-center">
                <XCircle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-rose-700">
                {stats.students_absent + stats.teams_absent + stats.teachers_absent}
              </span>
              <span className="text-xs text-slate-500">total absentees</span>
            </div>
            <div className="mt-2 text-xs text-slate-500">
              {stats.students_absent} students • {stats.teams_absent} teams • {stats.teachers_absent} faculty
            </div>
          </CardContent>
        </Card>

        {/* Metric 7: Active Schedule Sessions */}
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Active Sessions</span>
              <div className="h-8 w-8 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center">
                <Calendar className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-indigo-900">{stats.active_schedules_today}</span>
              <span className="text-xs text-slate-500">competition slots</span>
            </div>
            <div className="mt-2 text-xs text-slate-500">
              Across Sri Krishna Aud. & Sharada Hall
            </div>
          </CardContent>
        </Card>

        {/* Metric 8: Active Festival Day */}
        <Card className="border-slate-200 shadow-sm bg-gradient-to-br from-white to-amber-50/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Event Timeline</span>
              <div className="h-8 w-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                <MapPin className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">3 Days</span>
              <span className="text-xs text-slate-500">Dec 17 - 19, 2026</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              {[1, 2, 3].map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDay(d)}
                  className={`px-2 py-0.5 text-xs rounded font-medium transition-colors ${
                    selectedDay === d
                      ? "bg-amber-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Day {d}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Guided Roll Call Selector Section */}
      <Card className="border-amber-300 shadow-md bg-gradient-to-r from-amber-50/50 via-white to-orange-50/30">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-amber-600" />
                Launch Guided Attendance Roll Call
              </CardTitle>
              <CardDescription>
                Follow the 4-step workflow to select an event day, competition, and session to begin marking attendance.
              </CardDescription>
            </div>
            <Badge className="bg-amber-100 text-amber-800 border-amber-300">
              Interactive Workflow
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Step 1: Select Day */}
            <div className="space-y-1.5 p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <span className="flex h-5 w-5 rounded-full bg-amber-600 text-white text-[11px] items-center justify-center font-bold">1</span>
                Event Day
              </label>
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {[1, 2, 3].map((dayNum) => (
                  <button
                    key={dayNum}
                    type="button"
                    onClick={() => {
                      setSelectedDay(dayNum);
                      setSelectedCompCode("");
                      setSelectedScheduleId("");
                    }}
                    className={`py-2 px-3 text-xs font-medium rounded-lg border text-center transition-all ${
                      selectedDay === dayNum
                        ? "border-amber-500 bg-amber-50 text-amber-900 font-semibold shadow-sm"
                        : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    Day {dayNum}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Select Competition */}
            <div className="space-y-1.5 p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <span className="flex h-5 w-5 rounded-full bg-amber-600 text-white text-[11px] items-center justify-center font-bold">2</span>
                Competition ({filteredComps.length} Available)
              </label>
              <select
                value={selectedCompCode}
                onChange={(e) => {
                  setSelectedCompCode(e.target.value);
                  setSelectedScheduleId("");
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="">-- Select Competition --</option>
                {filteredComps.map((comp) => (
                  <option key={comp.id} value={comp.competition_code}>
                    {comp.competition_code} - {comp.name_english}
                  </option>
                ))}
              </select>
            </div>

            {/* Step 3: Select Session / Slot */}
            <div className="space-y-1.5 p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <span className="flex h-5 w-5 rounded-full bg-amber-600 text-white text-[11px] items-center justify-center font-bold">3</span>
                Schedule Slot & Venue
              </label>
              <select
                value={selectedScheduleId}
                onChange={(e) => setSelectedScheduleId(e.target.value)}
                disabled={filteredSchedules.length === 0}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50"
              >
                <option value="">-- All Matching Sessions --</option>
                {filteredSchedules.map((sch) => (
                  <option key={sch.id} value={sch.id}>
                    {sch.schedule_code} ({sch.start_time}) - {sch.venue_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Step 4 Action Buttons */}
          <div className="mt-4 pt-4 border-t border-amber-200/60 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              {selectedComp ? (
                <span>
                  Ready to mark attendance for <strong>{selectedComp.name_english}</strong> on Day {selectedDay}.
                </span>
              ) : (
                <span>Select a competition above or choose direct desk below.</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/attendance/students${
                  selectedCompCode
                    ? `?competition_id=${selectedCompCode}&event_day=${selectedDay}${
                        selectedScheduleId ? `&schedule_id=${selectedScheduleId}` : ""
                      }`
                    : `?event_day=${selectedDay}`
                }`}
              >
                <Button className="bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs">
                  <UserCheck className="h-4 w-4 mr-1.5" />
                  Mark Student Roll Call
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Button>
              </Link>

              <Link
                href={`/attendance/teams${
                  selectedCompCode
                    ? `?competition_id=${selectedCompCode}&event_day=${selectedDay}`
                    : `?event_day=${selectedDay}`
                }`}
              >
                <Button variant="outline" className="border-amber-500 text-amber-900 hover:bg-amber-50 text-xs">
                  <Users className="h-4 w-4 mr-1.5 text-amber-600" />
                  Mark Group Troupe Roll Call
                </Button>
              </Link>

              <Link href={`/attendance/teachers?event_day=${selectedDay}`}>
                <Button variant="ghost" className="text-slate-700 hover:text-slate-900 text-xs">
                  <GraduationCap className="h-4 w-4 mr-1.5 text-purple-600" />
                  Faculty Duty Check-in
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Two Column Layout: Quick Action Desks & Live Audit Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Dedicated Attendance Modules */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Attendance Verification Desks</h2>
            <span className="text-xs text-slate-500">Select participant category</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Desk 1: Individual Students */}
            <Card className="hover:shadow-md transition-shadow border-slate-200">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-300 text-[10px]">
                    {stats.students_present}/{stats.total_registered_students} Present
                  </Badge>
                </div>
                <CardTitle className="text-sm font-bold text-slate-900 mt-2">
                  Student Roll Call
                </CardTitle>
                <CardDescription className="text-xs">
                  Individual participant check-in, permanent ID scanning, and single-click roll call.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-2">
                <Link href="/attendance/students">
                  <Button variant="outline" size="sm" className="w-full text-xs font-medium justify-between group">
                    <span>Open Student Desk</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Desk 2: Group Troupes */}
            <Card className="hover:shadow-md transition-shadow border-slate-200">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                    <Users className="h-5 w-5" />
                  </div>
                  <Badge variant="outline" className="bg-blue-50 text-blue-800 border-blue-300 text-[10px]">
                    {stats.teams_present}/{stats.total_registered_teams} Troupes
                  </Badge>
                </div>
                <CardTitle className="text-sm font-bold text-slate-900 mt-2">
                  Group / Team Attendance
                </CardTitle>
                <CardDescription className="text-xs">
                  Two-tier roll call: overall troupe summary status plus individual member verification.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-2">
                <Link href="/attendance/teams">
                  <Button variant="outline" size="sm" className="w-full text-xs font-medium justify-between group">
                    <span>Open Troupe Desk</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Desk 3: Faculty Duty */}
            <Card className="hover:shadow-md transition-shadow border-slate-200">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <Badge variant="outline" className="bg-purple-50 text-purple-800 border-purple-300 text-[10px]">
                    {stats.teachers_present}/{stats.total_assigned_teachers} On-Duty
                  </Badge>
                </div>
                <CardTitle className="text-sm font-bold text-slate-900 mt-2">
                  Teacher Faculty Duty
                </CardTitle>
                <CardDescription className="text-xs">
                  Stage managers, judge coordinators, and registration in-charges check-in.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-2">
                <Link href="/attendance/teachers">
                  <Button variant="outline" size="sm" className="w-full text-xs font-medium justify-between group">
                    <span>Open Faculty Desk</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Quick Info Alert */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3 text-xs text-amber-900">
            <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Festival Protocol Notice</p>
              <p className="text-amber-800">
                In strict accordance with festival guidelines, roll-call attendance is recorded internally for logistics, certificates, and memento issuance. Participant attendance status is <strong>never displayed on public audience screens or the central LED wall</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Live Roll-Call Audit Stream */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <History className="h-4 w-4 text-slate-600" />
              Recent Roll Call Stream
            </h2>
            <Link href="/attendance/history" className="text-xs text-amber-700 hover:text-amber-800 font-semibold">
              View All &rarr;
            </Link>
          </div>

          <Card className="border-slate-200 shadow-sm">
            <CardContent className="p-3 divide-y divide-slate-100">
              {history.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  No attendance activity recorded yet.
                </div>
              ) : (
                history.map((item) => (
                  <div key={item.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 truncate max-w-[170px]">
                        {item.participant_name}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <Badge
                        variant="outline"
                        className={`text-[9px] px-1 py-0 h-4 ${
                          item.new_status === "PRESENT"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                            : item.new_status === "ABSENT"
                            ? "bg-rose-50 text-rose-700 border-rose-300"
                            : "bg-slate-100 text-slate-700 border-slate-300"
                        }`}
                      >
                        {item.previous_status} &rarr; {item.new_status}
                      </Badge>
                      <span className="text-slate-500 truncate text-[10px]">
                        {item.competition_name}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 line-clamp-1 italic">
                      "{item.reason}" • {item.corrected_by_name}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
