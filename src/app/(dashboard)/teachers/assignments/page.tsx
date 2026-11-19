"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Users,
  Trophy,
  MapPin,
  Search,
  Building2,
  Calendar,
  Filter,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  INITIAL_TEACHERS,
  INITIAL_TEACHER_STUDENT_ASSIGNMENTS,
  INITIAL_TEACHER_COMPETITION_ASSIGNMENTS,
} from "@/lib/teachers/store";

export default function GlobalTeacherAssignmentsPage() {
  const [activeTab, setActiveTab] = useState<"STUDENTS" | "COMPETITIONS">("STUDENTS");
  const [query, setQuery] = useState("");

  const studentAssignments = INITIAL_TEACHER_STUDENT_ASSIGNMENTS.filter((a) => {
    if (a.status !== "ACTIVE") return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      a.teacher_name?.toLowerCase().includes(q) ||
      a.student_name.toLowerCase().includes(q) ||
      a.student_code.toLowerCase().includes(q) ||
      a.institution_name.toLowerCase().includes(q) ||
      a.assignment_type.toLowerCase().includes(q)
    );
  });

  const compAssignments = INITIAL_TEACHER_COMPETITION_ASSIGNMENTS.filter((a) => {
    if (a.status !== "ACTIVE") return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      a.teacher_name?.toLowerCase().includes(q) ||
      a.competition_name.toLowerCase().includes(q) ||
      a.competition_code.toLowerCase().includes(q) ||
      a.assignment_type.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#829B91]">
              Phase 6 • Master Allocations
            </span>
            <Badge variant="outline" className="border-[#829B91] text-[#829B91] bg-[#829B91]/10 text-[11px] font-mono">
              Cross-Module Central Roster
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E293B] flex items-center gap-2">
            <Users className="h-6 w-6 text-[#829B91]" />
            Teacher Assignments & Coordination Roster
          </h1>
          <p className="text-sm text-[#64748B]">
            Unified view of all active student mentorship assignments and competition coordinator duties across festival days.
          </p>
        </div>

        <Link href="/teachers">
          <Button variant="outline" size="sm" className="border-[#CBD5E1]">
            <GraduationCap className="h-4 w-4 mr-1.5" />
            Teacher Directory
          </Button>
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#E2E8F0] space-x-2">
        <button
          onClick={() => setActiveTab("STUDENTS")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "STUDENTS"
              ? "border-[#829B91] text-[#829B91]"
              : "border-transparent text-[#64748B] hover:text-[#1E293B]"
          }`}
        >
          <Users className="h-4 w-4" />
          Student Mentorship Allocations ({INITIAL_TEACHER_STUDENT_ASSIGNMENTS.length})
        </button>
        <button
          onClick={() => setActiveTab("COMPETITIONS")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "COMPETITIONS"
              ? "border-[#D97706] text-[#D97706]"
              : "border-transparent text-[#64748B] hover:text-[#1E293B]"
          }`}
        >
          <Trophy className="h-4 w-4" />
          Competition Coordinator Allocations ({INITIAL_TEACHER_COMPETITION_ASSIGNMENTS.length})
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
        <Input
          placeholder={
            activeTab === "STUDENTS"
              ? "Search by teacher name, student name, student ID, institution, or role..."
              : "Search by teacher name, competition, code, or role..."
          }
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9 bg-white border-[#E2E8F0] text-sm"
        />
      </div>

      {/* Content Table */}
      {activeTab === "STUDENTS" ? (
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-medium text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5">Assigned Teacher</th>
                  <th className="px-4 py-3.5">Mentored Student</th>
                  <th className="px-4 py-3.5">Class & Category</th>
                  <th className="px-4 py-3.5">Institution</th>
                  <th className="px-4 py-3.5">Assignment Role</th>
                  <th className="px-4 py-3.5">Assigned Date</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {studentAssignments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-xs text-[#64748B]">
                      No student assignments found matching your search.
                    </td>
                  </tr>
                ) : (
                  studentAssignments.map((a) => (
                    <tr key={a.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/teachers/${a.teacher_id}`}
                          className="font-medium text-[#1E293B] hover:text-[#829B91]"
                        >
                          {a.teacher_name}
                        </Link>
                        <div className="text-[11px] font-mono text-[#829B91]">{a.teacher_code}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/students/${a.student_id}`}
                          className="font-medium text-[#1E293B] hover:text-[#829B91]"
                        >
                          {a.student_name}
                        </Link>
                        <div className="text-[11px] font-mono text-[#64748B]">{a.student_code}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#475569]">
                        <div>{a.class_name}</div>
                        <div className="text-[11px] text-[#829B91]">{a.category_name}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#334155]">
                        <div className="truncate max-w-[180px]">{a.institution_name}</div>
                        {a.branch_name && (
                          <div className="text-[11px] text-[#94A3B8]">• {a.branch_name}</div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="outline" className="text-[10px] font-mono border-[#CBD5E1]">
                          {a.assignment_type.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#64748B]">
                        {new Date(a.assigned_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link href={`/teachers/${a.teacher_id}/students`}>
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-[#829B91]">
                            Manage
                            <ArrowRight className="h-3 w-3 ml-1" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-medium text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5">Coordinator Teacher</th>
                  <th className="px-4 py-3.5">Assigned Competition</th>
                  <th className="px-4 py-3.5">Event Day</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Assigned Date</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {compAssignments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-[#64748B]">
                      No competition coordinator assignments found matching your search.
                    </td>
                  </tr>
                ) : (
                  compAssignments.map((ca) => (
                    <tr key={ca.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/teachers/${ca.teacher_id}`}
                          className="font-medium text-[#1E293B] hover:text-[#829B91]"
                        >
                          {ca.teacher_name}
                        </Link>
                        <div className="text-[11px] font-mono text-[#829B91]">{ca.teacher_code}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[#1E293B]">{ca.competition_name}</div>
                        <div className="text-[11px] text-[#829B91] font-mono">
                          {ca.competition_code} {ca.competition_name_telugu && `• ${ca.competition_name_telugu}`}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="outline" className="text-[11px] font-mono border-amber-300 bg-amber-50 text-amber-800">
                          Day {ca.event_day} (Dec {16 + ca.event_day})
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="secondary" className="text-[10px] font-mono">
                          {ca.assignment_type.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#64748B]">
                        {new Date(ca.assigned_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link href={`/teachers/${ca.teacher_id}/competitions`}>
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-[#D97706]">
                            Manage
                            <ArrowRight className="h-3 w-3 ml-1" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
