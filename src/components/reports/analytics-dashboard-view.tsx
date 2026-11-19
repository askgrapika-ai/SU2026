"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Building2,
  GraduationCap,
  Users,
  UserCheck,
  Calendar,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Award,
  Layers,
  MapPin,
  ShieldCheck,
  Tag,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AnalyticsOverviewStats } from "@/types/reports";

interface AnalyticsDashboardViewProps {
  stats: AnalyticsOverviewStats;
  dayWiseData: Array<{ day: string; registrations: number; students: number; competitions: number }>;
  categoryData: Array<{ category: string; students: number; registrations: number }>;
  formatData: Array<{ name: string; value: number; color: string }>;
  institutionData: Array<{ name: string; value: number; color: string }>;
  attendanceData: Array<{ name: string; value: number; color: string }>;
}

export function AnalyticsDashboardView({
  stats,
  dayWiseData,
  categoryData,
  formatData,
  institutionData,
  attendanceData,
}: AnalyticsDashboardViewProps) {
  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 p-6 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              <span>Phase 11: Reports & Analytics Management</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              Event Intelligence & Central Analytics Hub
            </h1>
            <p className="text-emerald-100 text-sm max-w-2xl">
              Comprehensive event statistics, multi-dimensional participation metrics, and audit-grade reporting for Bharatiya Samskruti Utsav 2026.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link href="/reports/export">
              <Button size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold shadow-md">
                <Download className="h-4 w-4 mr-1.5" />
                Export Center
              </Button>
            </Link>
            <Link href="/attendance">
              <Button variant="outline" size="sm" className="bg-white/10 hover:bg-white/20 text-white border-white/30 backdrop-blur-sm">
                <UserCheck className="h-4 w-4 mr-1.5" />
                Attendance Desk
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* 14 Summary Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* Card 1: Total Institutions */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-emerald-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase">
              <span>Institutions</span>
              <Building2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900">{stats.total_institutions}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {stats.total_schools} sch • {stats.total_colleges} col
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Total Schools */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-emerald-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase">
              <span>Schools</span>
              <Building2 className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900">{stats.total_schools}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">{stats.schools_ratio}% of total</div>
          </CardContent>
        </Card>

        {/* Card 3: Total Colleges */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-emerald-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase">
              <span>Colleges</span>
              <Building2 className="h-4 w-4 text-purple-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900">{stats.total_colleges}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">{stats.colleges_ratio}% of total</div>
          </CardContent>
        </Card>

        {/* Card 4: Total Students */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-emerald-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase">
              <span>Master Students</span>
              <Users className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900">{stats.total_students}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">{stats.unique_registered_students} entered</div>
          </CardContent>
        </Card>

        {/* Card 5: Total Teachers */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-emerald-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase">
              <span>Teachers</span>
              <GraduationCap className="h-4 w-4 text-teal-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900">{stats.total_teachers}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Faculty duty roster</div>
          </CardContent>
        </Card>

        {/* Card 6: Total Competitions */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-emerald-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase">
              <span>Competitions</span>
              <Award className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900">{stats.total_competitions}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Across 3 event days</div>
          </CardContent>
        </Card>

        {/* Card 7: Total Registrations */}
        <Card className="border-emerald-300 shadow-sm bg-emerald-50/40 hover:border-emerald-400 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-emerald-800 text-[11px] font-semibold uppercase">
              <span>Total Entries</span>
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-emerald-950">{stats.total_registrations}</div>
            <div className="text-[10px] text-emerald-700 mt-0.5">{stats.unique_registered_students} unique pupils</div>
          </CardContent>
        </Card>

        {/* Card 8: Individual Registrations */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-emerald-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase">
              <span>Individual</span>
              <UserCheck className="h-4 w-4 text-slate-700" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900">{stats.individual_registrations}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Solo participants</div>
          </CardContent>
        </Card>

        {/* Card 9: Group / Team Registrations */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-emerald-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase">
              <span>Group Troupes</span>
              <Users className="h-4 w-4 text-blue-700" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900">{stats.group_registrations}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">{stats.total_team_members} performers</div>
          </CardContent>
        </Card>

        {/* Card 10: Pre-Registrations */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-emerald-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase">
              <span>Pre-Registrations</span>
              <Calendar className="h-4 w-4 text-purple-700" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900">{stats.pre_registrations}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Advance sign-ups</div>
          </CardContent>
        </Card>

        {/* Card 11: Spot Registrations */}
        <Card className="border-slate-200 shadow-sm bg-white hover:border-emerald-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase">
              <span>Spot Entries</span>
              <Clock className="h-4 w-4 text-amber-700" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900">{stats.spot_registrations}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">On-ground desk</div>
          </CardContent>
        </Card>

        {/* Card 12: Students Present */}
        <Card className="border-emerald-200 shadow-sm bg-emerald-50/30 hover:border-emerald-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-emerald-800 text-[11px] font-semibold uppercase">
              <span>Present</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-emerald-900">{stats.students_present}</div>
            <div className="text-[10px] text-emerald-700 mt-0.5">{stats.attendance_percentage}% marked turnout</div>
          </CardContent>
        </Card>

        {/* Card 13: Students Absent */}
        <Card className="border-rose-200 shadow-sm bg-rose-50/30 hover:border-rose-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-rose-800 text-[11px] font-semibold uppercase">
              <span>Absent</span>
              <XCircle className="h-4 w-4 text-rose-600" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-rose-900">{stats.students_absent}</div>
            <div className="text-[10px] text-rose-700 mt-0.5">Unreported</div>
          </CardContent>
        </Card>

        {/* Card 14: Students Not Marked */}
        <Card className="border-slate-200 shadow-sm bg-slate-50/50 hover:border-slate-300 transition-colors">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-slate-600 text-[11px] font-semibold uppercase">
              <span>Not Marked</span>
              <Clock className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-800">{stats.students_not_marked}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Pending roll call</div>
          </CardContent>
        </Card>
      </div>

      {/* Recharts Visual Analytics Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Chart 1: Day-Wise Registration Trend */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center justify-between">
              <span>Day-Wise Registration Volume</span>
              <Badge variant="outline" className="text-[10px]">3 Days</Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              Registrations & unique student participants per festival day.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-2">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dayWiseData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#ffffff", borderRadius: "8px", fontSize: "11px", borderColor: "#e2e8f0" }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="registrations" name="Registrations" fill="#059669" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="students" name="Unique Students" fill="#0284c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Chart 2: Category-Wise Student Distribution */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center justify-between">
              <span>Category-Wise Student Distribution</span>
              <Badge variant="outline" className="text-[10px]">5 Groups</Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              Student enrollment across Sub-Juniors, Juniors, Seniors & Super Seniors.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-2">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#ffffff", borderRadius: "8px", fontSize: "11px", borderColor: "#e2e8f0" }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="students" name="Enrolled Students" fill="#d97706" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="registrations" name="Entries" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Chart 3: Attendance Verification Breakdown */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center justify-between">
              <span>Attendance Status Ratio</span>
              <Badge className="bg-emerald-100 text-emerald-800 text-[10px]">{stats.attendance_percentage}% Turnout</Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              Present vs Absent vs Pending Roll Call across all registered pupils.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-2">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={attendanceData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {attendanceData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#ffffff", borderRadius: "8px", fontSize: "11px", borderColor: "#e2e8f0" }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Chart 4: Schools vs Colleges */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center justify-between">
              <span>Schools vs Colleges</span>
              <Badge variant="outline" className="text-[10px]">{stats.total_institutions} Total</Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              Institutional distribution of participating educational bodies.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-2">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={institutionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {institutionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#ffffff", borderRadius: "8px", fontSize: "11px", borderColor: "#e2e8f0" }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Chart 5: Individual vs Group Format */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center justify-between">
              <span>Participation Format</span>
              <Badge variant="outline" className="text-[10px]">{stats.total_registrations} Entries</Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              Solo individual contenders vs group choral & dance troupes.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-2">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={formatData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {formatData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#ffffff", borderRadius: "8px", fontSize: "11px", borderColor: "#e2e8f0" }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Quick Reports Directory Card */}
        <Card className="border-emerald-200 shadow-sm bg-gradient-to-br from-white to-emerald-50/30">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-emerald-600" />
              <span>Dedicated Reports Directory</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Quick access to all 11 granular analytics sections.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-2">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <Link href="/reports/students" className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors flex items-center justify-between">
                <span>Students</span>
                <ArrowRight className="h-3 w-3 text-slate-400" />
              </Link>
              <Link href="/reports/institutions" className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors flex items-center justify-between">
                <span>Institutions</span>
                <ArrowRight className="h-3 w-3 text-slate-400" />
              </Link>
              <Link href="/reports/registrations" className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors flex items-center justify-between">
                <span>Registrations</span>
                <ArrowRight className="h-3 w-3 text-slate-400" />
              </Link>
              <Link href="/reports/competitions" className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors flex items-center justify-between">
                <span>Competitions</span>
                <ArrowRight className="h-3 w-3 text-slate-400" />
              </Link>
              <Link href="/reports/day-wise" className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors flex items-center justify-between">
                <span>Day-Wise</span>
                <ArrowRight className="h-3 w-3 text-slate-400" />
              </Link>
              <Link href="/reports/categories" className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors flex items-center justify-between">
                <span>Categories</span>
                <ArrowRight className="h-3 w-3 text-slate-400" />
              </Link>
              <Link href="/reports/teachers" className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors flex items-center justify-between">
                <span>Teachers</span>
                <ArrowRight className="h-3 w-3 text-slate-400" />
              </Link>
              <Link href="/reports/teams" className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors flex items-center justify-between">
                <span>Group Teams</span>
                <ArrowRight className="h-3 w-3 text-slate-400" />
              </Link>
              <Link href="/reports/attendance" className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors flex items-center justify-between">
                <span>Attendance</span>
                <ArrowRight className="h-3 w-3 text-slate-400" />
              </Link>
              <Link href="/reports/venues" className="p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-colors flex items-center justify-between">
                <span>Venues & Slots</span>
                <ArrowRight className="h-3 w-3 text-slate-400" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
