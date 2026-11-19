"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  GraduationCap,
  ArrowLeft,
  Download,
  Printer,
  Building2,
  Users,
  Trophy,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Briefcase,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TeacherReportsData } from "@/types/teacher";
import { getTeacherReportsAction } from "@/lib/teachers/actions";
import { INITIAL_TEACHERS } from "@/lib/teachers/store";

export default function TeacherReportsPage() {
  const [data, setData] = useState<TeacherReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeReportTab, setActiveReportTab] = useState<
    "INSTITUTIONS" | "BRANCHES" | "DESIGNATIONS" | "STUDENTS" | "COMPETITIONS" | "ROLES"
  >("INSTITUTIONS");

  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await getTeacherReportsAction();
      if (res.success && res.data) {
        setData(res.data);
      }
      setLoading(false);
    }
    load();
  }, []);

  const handleExportXLSX = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();

    // Sheet 1: Master Summary
    const summaryData = [
      { Metric: "Total Faculty & Coordinators", Value: data.total_teachers },
      { Metric: "Active Faculty", Value: data.active_teachers },
      { Metric: "Inactive Faculty", Value: data.inactive_teachers },
      { Metric: "School Teachers", Value: data.school_teachers },
      { Metric: "College Faculty", Value: data.college_teachers },
      { Metric: "Active Student Mentorship Allocations", Value: data.total_student_assignments },
      { Metric: "Active Competition Coordinator Allocations", Value: data.total_competition_assignments },
    ];
    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Summary KPIs");

    // Sheet 2: Teachers by Institution
    const instData = data.teachers_by_institution.map((i) => ({
      "Institution Code": i.institution_code,
      "Institution Name": i.institution_name,
      "Type": i.institution_type,
      "Total Teachers": i.teacher_count,
      "Active Teachers": i.active_count,
    }));
    const wsInst = XLSX.utils.json_to_sheet(instData);
    XLSX.utils.book_append_sheet(wb, wsInst, "By Institution");

    // Sheet 3: Student Assignments
    const stuData = data.teachers_by_student_assignments.map((s) => ({
      "Teacher ID": s.teacher_code,
      "Teacher Name": s.teacher_name,
      "Institution": s.institution_name,
      "Mentored Students Count": s.assigned_students_count,
    }));
    const wsStu = XLSX.utils.json_to_sheet(stuData);
    XLSX.utils.book_append_sheet(wb, wsStu, "Student Allocations");

    // Sheet 4: Competition Coordinators
    const compData = data.teachers_by_competition.map((c) => ({
      "Competition Code": c.competition_code,
      "Competition Name": c.competition_name,
      "Event Day": `Day ${c.event_day}`,
      "Assigned Coordinators": c.coordinator_count,
    }));
    const wsComp = XLSX.utils.json_to_sheet(compData);
    XLSX.utils.book_append_sheet(wb, wsComp, "Competition Coordinators");

    XLSX.writeFile(wb, `Teacher_Management_Reports_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const handleExportCSV = () => {
    if (!data) return;
    const headers = ["Category", "Metric / Entity", "Value / Count"];
    const rows: string[][] = [
      ["Summary", "Total Teachers", String(data.total_teachers)],
      ["Summary", "Active Teachers", String(data.active_teachers)],
      ["Summary", "Inactive Teachers", String(data.inactive_teachers)],
      ["Summary", "School Teachers", String(data.school_teachers)],
      ["Summary", "College Teachers", String(data.college_teachers)],
      ["Summary", "Total Student Allocations", String(data.total_student_assignments)],
      ["Summary", "Total Competition Allocations", String(data.total_competition_assignments)],
    ];

    data.teachers_by_institution.forEach((i) => {
      rows.push(["Institution", `"${i.institution_name}"`, String(i.teacher_count)]);
    });

    data.teachers_by_designation.forEach((d) => {
      rows.push(["Designation", `"${d.designation}"`, String(d.count)]);
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `teachers-report-${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-3">
          <Link href="/teachers">
            <Button variant="ghost" size="sm" className="h-9 w-9 p-0 text-[#64748B]">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#829B91]">
                Phase 6 • Analytics & Reports
              </span>
              <Badge variant="outline" className="border-[#829B91] text-[#829B91] bg-[#829B91]/10 text-[11px] font-mono">
                10 Core Report Metrics
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1E293B] flex items-center gap-2">
              <FileSpreadsheet className="h-6 w-6 text-[#829B91]" />
              Teacher & Coordinator Reports
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="border-[#CBD5E1] text-[#475569]"
          >
            <Download className="h-3.5 w-3.5 mr-1.5" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportXLSX}
            className="border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100"
          >
            <Download className="h-3.5 w-3.5 mr-1.5 text-emerald-700" />
            Export Excel (.xlsx)
          </Button>
          <Button
            size="sm"
            onClick={() => window.print()}
            className="bg-[#829B91] hover:bg-[#728B81] text-white"
          >
            <Printer className="h-3.5 w-3.5 mr-1.5" />
            Print Report
          </Button>
        </div>
      </div>

      {loading || !data ? (
        <div className="p-12 text-center text-sm text-[#64748B]">
          <div className="w-5 h-5 border-2 border-[#829B91] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          Compiling relational teacher statistics...
        </div>
      ) : (
        <>
          {/* Top 4 Primary KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-[#E2E8F0] shadow-sm">
              <div className="flex items-center justify-between text-[#64748B] text-xs mb-1">
                <span className="font-medium">Total Registered Faculty</span>
                <GraduationCap className="h-4 w-4 text-[#829B91]" />
              </div>
              <div className="text-2xl font-bold text-[#1E293B]">{data.total_teachers}</div>
              <div className="text-[11px] text-[#64748B] mt-1 flex items-center gap-2">
                <span className="text-emerald-700 font-medium">{data.active_teachers} Active</span>
                <span>•</span>
                <span className="text-slate-500">{data.inactive_teachers} Inactive</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#E2E8F0] shadow-sm">
              <div className="flex items-center justify-between text-[#64748B] text-xs mb-1">
                <span className="font-medium">School vs College Faculty</span>
                <Building2 className="h-4 w-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-[#1E293B]">
                {data.school_teachers} <span className="text-xs font-normal text-[#94A3B8]">/</span> {data.college_teachers}
              </div>
              <div className="text-[11px] text-[#64748B] mt-1">
                {Math.round((data.school_teachers / data.total_teachers) * 100)}% Schools • {Math.round((data.college_teachers / data.total_teachers) * 100)}% Colleges
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#E2E8F0] shadow-sm">
              <div className="flex items-center justify-between text-[#64748B] text-xs mb-1">
                <span className="font-medium">Student Mentorships</span>
                <Users className="h-4 w-4 text-[#829B91]" />
              </div>
              <div className="text-2xl font-bold text-[#1E293B]">{data.total_student_assignments}</div>
              <div className="text-[11px] text-[#64748B] mt-1">
                Active student-to-teacher mentorship links
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#E2E8F0] shadow-sm">
              <div className="flex items-center justify-between text-[#64748B] text-xs mb-1">
                <span className="font-medium">Competition Duty Allocations</span>
                <Trophy className="h-4 w-4 text-[#D97706]" />
              </div>
              <div className="text-2xl font-bold text-[#1E293B]">{data.total_competition_assignments}</div>
              <div className="text-[11px] text-[#64748B] mt-1">
                Coordinators across 14 festival competitions
              </div>
            </div>
          </div>

          {/* Sub-Report Navigation Tabs */}
          <div className="flex border-b border-[#E2E8F0] space-x-1 overflow-x-auto pb-1 text-xs sm:text-sm">
            {[
              { key: "INSTITUTIONS", label: "By Institution" },
              { key: "BRANCHES", label: "By Branch" },
              { key: "DESIGNATIONS", label: "By Designation" },
              { key: "STUDENTS", label: "Student Allocations" },
              { key: "COMPETITIONS", label: "Competition Duty" },
              { key: "ROLES", label: "Assignment Roles" },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveReportTab(tab.key as any)}
                className={`px-3.5 py-2 font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activeReportTab === tab.key
                    ? "bg-[#829B91] text-white shadow-sm"
                    : "text-[#64748B] hover:text-[#1E293B] hover:bg-[#F1F5F9]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Active Sub-Report Card */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
            {activeReportTab === "INSTITUTIONS" && (
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
                  <h3 className="font-semibold text-sm text-[#1E293B]">
                    Institution-Wise Teacher Distribution ({data.teachers_by_institution.length} Institutions)
                  </h3>
                  <Badge variant="outline" className="text-xs font-mono border-[#CBD5E1]">
                    Relational Master
                  </Badge>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#F8FAFC] text-[#475569] font-medium text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3">Code</th>
                        <th className="px-4 py-3">Institution Name</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3 text-center">Faculty Count</th>
                        <th className="px-4 py-3 text-center">Active Faculty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {data.teachers_by_institution.map((inst) => (
                        <tr key={inst.institution_id} className="hover:bg-[#F8FAFC]">
                          <td className="px-4 py-3 font-mono text-xs text-[#829B91] font-semibold">
                            {inst.institution_code}
                          </td>
                          <td className="px-4 py-3 font-medium text-[#1E293B]">
                            {inst.institution_name}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant="secondary"
                              className={`text-[10px] ${
                                inst.institution_type === "SCHOOL"
                                  ? "bg-blue-50 text-blue-700"
                                  : "bg-purple-50 text-purple-700"
                              }`}
                            >
                              {inst.institution_type}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-center font-mono font-bold text-[#1E293B]">
                            {inst.teacher_count}
                          </td>
                          <td className="px-4 py-3 text-center font-mono text-emerald-700 font-medium">
                            {inst.active_count}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeReportTab === "BRANCHES" && (
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
                  <h3 className="font-semibold text-sm text-[#1E293B]">
                    Branch-Wise Faculty Allocations ({data.teachers_by_branch.length} Branches)
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#F8FAFC] text-[#475569] font-medium text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3">Branch Name</th>
                        <th className="px-4 py-3">Parent Institution</th>
                        <th className="px-4 py-3 text-center">Assigned Faculty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {data.teachers_by_branch.map((b) => (
                        <tr key={b.branch_id} className="hover:bg-[#F8FAFC]">
                          <td className="px-4 py-3 font-semibold text-[#1E293B]">{b.branch_name}</td>
                          <td className="px-4 py-3 text-[#475569]">{b.institution_name}</td>
                          <td className="px-4 py-3 text-center font-mono font-bold text-[#829B91]">
                            {b.teacher_count}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeReportTab === "DESIGNATIONS" && (
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
                  <h3 className="font-semibold text-sm text-[#1E293B]">
                    Teachers by Academic Designation & Role
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {data.teachers_by_designation.map((d) => (
                    <div
                      key={d.designation}
                      className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4 text-[#829B91]" />
                        <span className="font-medium text-[#1E293B]">{d.designation}</span>
                      </div>
                      <Badge variant="outline" className="font-mono font-bold border-[#829B91] text-[#829B91]">
                        {d.count} Faculty
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeReportTab === "STUDENTS" && (
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
                  <h3 className="font-semibold text-sm text-[#1E293B]">
                    Faculty Student Mentorship Load
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#F8FAFC] text-[#475569] font-medium text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3">Teacher ID</th>
                        <th className="px-4 py-3">Teacher Name</th>
                        <th className="px-4 py-3">Institution</th>
                        <th className="px-4 py-3 text-center">Assigned Students</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {data.teachers_by_student_assignments.map((t) => (
                        <tr key={t.teacher_code} className="hover:bg-[#F8FAFC]">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-[#829B91]">
                            {t.teacher_code}
                          </td>
                          <td className="px-4 py-3 font-medium text-[#1E293B]">{t.teacher_name}</td>
                          <td className="px-4 py-3 text-xs text-[#475569]">{t.institution_name}</td>
                          <td className="px-4 py-3 text-center font-mono font-bold text-[#1E293B]">
                            {t.assigned_students_count}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeReportTab === "COMPETITIONS" && (
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
                  <h3 className="font-semibold text-sm text-[#1E293B]">
                    Competition Coordinator Deployment Across Festival Competitions
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#F8FAFC] text-[#475569] font-medium text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3">Code</th>
                        <th className="px-4 py-3">Competition</th>
                        <th className="px-4 py-3">Event Day</th>
                        <th className="px-4 py-3 text-center">Coordinator Count</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {data.teachers_by_competition.map((c) => (
                        <tr key={c.competition_code} className="hover:bg-[#F8FAFC]">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-[#D97706]">
                            {c.competition_code}
                          </td>
                          <td className="px-4 py-3 font-medium text-[#1E293B]">{c.competition_name}</td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className="text-[10px] border-amber-300 text-amber-800">
                              Day {c.event_day}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-center font-mono font-bold text-[#D97706]">
                            {c.coordinator_count}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeReportTab === "ROLES" && (
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
                  <h3 className="font-semibold text-sm text-[#1E293B]">
                    Faculty Deployment by Assignment Type
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {data.teachers_by_assignment_type.map((r) => (
                    <div
                      key={r.assignment_type}
                      className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl flex items-center justify-between text-xs"
                    >
                      <span className="font-mono font-semibold text-[#1E293B]">
                        {r.assignment_type.replace(/_/g, " ")}
                      </span>
                      <Badge variant="secondary" className="font-mono font-bold">
                        {r.count} Assignments
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
