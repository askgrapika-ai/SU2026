"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Plus,
  Search,
  Filter,
  Download,
  Building2,
  Phone,
  Mail,
  UserCheck,
  UserX,
  Eye,
  Edit,
  Users,
  Trophy,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  MoreVertical,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Teacher, TeacherFilterParams, TeacherStatus } from "@/types/teacher";
import { getTeachersAction, toggleTeacherStatusAction } from "@/lib/teachers/actions";
import { INITIAL_INSTITUTIONS } from "@/lib/institutions/store";

export default function TeachersDirectoryPage() {
  const [isPending, startTransition] = useTransition();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState<"ALL" | "ACTIVE" | "INACTIVE" | "SCHOOL" | "COLLEGE">("ALL");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedInstitutionId, setSelectedInstitutionId] = useState("");
  const [selectedDesignation, setSelectedDesignation] = useState("");
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadTeachers = (customPage = page, customTab = activeTab) => {
    startTransition(async () => {
      let statusFilter: "ACTIVE" | "INACTIVE" | "ALL" = "ALL";
      let instTypeFilter: "SCHOOL" | "COLLEGE" | "ALL" = "ALL";

      if (customTab === "ACTIVE") statusFilter = "ACTIVE";
      if (customTab === "INACTIVE") statusFilter = "INACTIVE";
      if (customTab === "SCHOOL") instTypeFilter = "SCHOOL";
      if (customTab === "COLLEGE") instTypeFilter = "COLLEGE";

      const params: TeacherFilterParams = {
        query: searchQuery,
        institution_id: selectedInstitutionId || undefined,
        designation: selectedDesignation || undefined,
        teacher_status: statusFilter,
        institution_type: instTypeFilter,
        page: customPage,
        limit: 10,
        sort_by: "teacher_code",
        sort_direction: "asc",
      };

      const res = await getTeachersAction(params);
      if (res.success && res.teachers) {
        setTeachers(res.teachers);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setPage(res.page);
      }
    });
  };

  useEffect(() => {
    loadTeachers(1, activeTab);
  }, [searchQuery, selectedInstitutionId, selectedDesignation, activeTab]);

  const handleToggleStatus = async (teacher: Teacher) => {
    const newStatus: TeacherStatus = teacher.teacher_status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const res = await toggleTeacherStatusAction(teacher.id, newStatus);
    if (res.success) {
      setActionMessage({
        type: "success",
        text: `Teacher ${teacher.teacher_name} is now marked ${newStatus}.`,
      });
      loadTeachers(page, activeTab);
    } else {
      setActionMessage({
        type: "error",
        text: res.error || "Failed to update teacher status.",
      });
    }
    setTimeout(() => setActionMessage(null), 4000);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedInstitutionId("");
    setSelectedDesignation("");
    setActiveTab("ALL");
  };

  // CSV Export utility
  const handleExportCSV = () => {
    if (teachers.length === 0) return;
    const headers = [
      "Teacher ID",
      "Teacher Name",
      "Institution",
      "Branch",
      "Type",
      "Designation",
      "Department",
      "Contact",
      "Email",
      "Assigned Students",
      "Assigned Competitions",
      "Status",
    ];

    const rows = teachers.map((t) => [
      t.teacher_code,
      `"${t.teacher_name}"`,
      `"${t.institution_name}"`,
      `"${t.branch_name || "-"}"`,
      t.institution_type,
      `"${t.designation}"`,
      `"${t.department || "-"}"`,
      t.contact_number,
      t.email || "-",
      t.assigned_students_count || 0,
      t.assigned_competitions_count || 0,
      t.teacher_status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `teachers-directory-${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#829B91]">
              Phase 6 • Faculty & Mentorship
            </span>
            <Badge variant="outline" className="border-[#829B91] text-[#829B91] bg-[#829B91]/10 text-[11px] font-mono">
              Central Master
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E293B] flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-[#829B91]" />
            Teacher Management
          </h1>
          <p className="text-sm text-[#64748B]">
            Maintain verified teacher master records, school affiliations, student mentorship allocations, and competition coordinators.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="border-[#CBD5E1] text-[#475569] hover:bg-[#F1F5F9]"
          >
            <Download className="h-4 w-4 mr-1.5" />
            Export CSV
          </Button>
          <Link href="/teachers/reports">
            <Button
              variant="outline"
              size="sm"
              className="border-[#CBD5E1] text-[#475569] hover:bg-[#F1F5F9]"
            >
              <FileSpreadsheet className="h-4 w-4 mr-1.5 text-[#829B91]" />
              Teacher Reports
            </Button>
          </Link>
          <Link href="/teachers/new">
            <Button size="sm" className="bg-[#829B91] hover:bg-[#728B81] text-white shadow-sm">
              <Plus className="h-4 w-4 mr-1.5" />
              Add Teacher
            </Button>
          </Link>
        </div>
      </div>

      {/* Action Notification Alert */}
      {actionMessage && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-sm ${
            actionMessage.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {actionMessage.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0" />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Navigation Quick Tabs */}
      <div className="flex border-b border-[#E2E8F0] space-x-1 overflow-x-auto pb-1 text-sm">
        {[
          { key: "ALL", label: "All Teachers" },
          { key: "ACTIVE", label: "Active" },
          { key: "INACTIVE", label: "Inactive" },
          { key: "SCHOOL", label: "Schools" },
          { key: "COLLEGE", label: "Colleges" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setActiveTab(tab.key as any);
              setPage(1);
            }}
            className={`px-4 py-2 font-medium text-xs sm:text-sm rounded-lg transition-colors whitespace-nowrap ${
              activeTab === tab.key
                ? "bg-[#829B91] text-white shadow-sm"
                : "text-[#64748B] hover:text-[#1E293B] hover:bg-[#F1F5F9]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search and Advanced Filters */}
      <div className="bg-white p-4 rounded-xl border border-[#E2E8F0] shadow-sm space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Live Search */}
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
            <Input
              placeholder="Search by ID (TCH-2026-...), name, institution, contact, or designation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-[#F8FAFC] border-[#E2E8F0] text-sm"
            />
          </div>

          {/* Filter by Institution */}
          <div>
            <select
              value={selectedInstitutionId}
              onChange={(e) => {
                setSelectedInstitutionId(e.target.value);
                setPage(1);
              }}
              className="w-full h-9 px-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#829B91]"
            >
              <option value="">All Institutions</option>
              {INITIAL_INSTITUTIONS.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.institution_name} ({inst.institution_type})
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Designation */}
          <div>
            <Input
              placeholder="Filter designation..."
              value={selectedDesignation}
              onChange={(e) => {
                setSelectedDesignation(e.target.value);
                setPage(1);
              }}
              className="bg-[#F8FAFC] border-[#E2E8F0] text-sm"
            />
          </div>
        </div>

        {/* Filter Summary & Clear */}
        {(searchQuery || selectedInstitutionId || selectedDesignation || activeTab !== "ALL") && (
          <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9] text-xs text-[#64748B]">
            <span>
              Showing filtered results ({total} teachers found)
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="h-7 text-xs text-[#829B91] hover:text-[#728B81]"
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Reset Filters
            </Button>
          </div>
        )}
      </div>

      {/* Teachers Directory Table */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-medium text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5">Teacher ID</th>
                <th className="px-4 py-3.5">Teacher Name & Designation</th>
                <th className="px-4 py-3.5">Institution & Branch</th>
                <th className="px-4 py-3.5">Contact</th>
                <th className="px-4 py-3.5 text-center">Allocated Students</th>
                <th className="px-4 py-3.5 text-center">Competitions</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {isPending ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-[#64748B]">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-[#829B91] border-t-transparent rounded-full animate-spin" />
                      Loading teachers database...
                    </div>
                  </td>
                </tr>
              ) : teachers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <GraduationCap className="h-10 w-10 text-[#CBD5E1] mx-auto mb-2" />
                    <h3 className="text-base font-semibold text-[#334155]">No teachers found</h3>
                    <p className="text-xs text-[#64748B] mt-1 max-w-sm mx-auto">
                      No teacher master records matched your current query or filter parameters.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearFilters}
                      className="mt-3 text-xs border-[#CBD5E1]"
                    >
                      Clear Filters
                    </Button>
                  </td>
                </tr>
              ) : (
                teachers.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                    {/* Teacher ID */}
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#829B91] whitespace-nowrap">
                      <Link
                        href={`/teachers/${teacher.id}`}
                        className="hover:underline hover:text-[#728B81]"
                      >
                        {teacher.teacher_code}
                      </Link>
                    </td>

                    {/* Teacher Name & Designation */}
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#1E293B]">
                        <Link
                          href={`/teachers/${teacher.id}`}
                          className="hover:text-[#829B91] transition-colors"
                        >
                          {teacher.teacher_name}
                        </Link>
                      </div>
                      <div className="text-xs text-[#64748B] flex items-center gap-1.5 mt-0.5">
                        <span>{teacher.designation}</span>
                        {teacher.department && (
                          <>
                            <span className="text-[#CBD5E1]">•</span>
                            <span className="text-[#94A3B8]">{teacher.department}</span>
                          </>
                        )}
                      </div>
                    </td>

                    {/* Institution & Branch */}
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-medium text-[#334155] flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-[#94A3B8] flex-shrink-0" />
                        <span className="truncate max-w-[200px]" title={teacher.institution_name}>
                          {teacher.institution_name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        <Badge
                          variant="secondary"
                          className={`text-[10px] px-1.5 py-0 font-medium ${
                            teacher.institution_type === "SCHOOL"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-purple-50 text-purple-700 border-purple-200"
                          }`}
                        >
                          {teacher.institution_type}
                        </Badge>
                        {teacher.branch_name && (
                          <span className="text-[11px] text-[#64748B] truncate max-w-[150px]">
                            • {teacher.branch_name}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Contact */}
                    <td className="px-4 py-3.5 text-xs text-[#475569] whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-[#334155] font-mono">
                        <Phone className="h-3 w-3 text-[#94A3B8]" />
                        {teacher.contact_number}
                      </div>
                      {teacher.email && (
                        <div className="flex items-center gap-1.5 text-[#64748B] text-[11px] mt-0.5">
                          <Mail className="h-3 w-3 text-[#94A3B8]" />
                          <span className="truncate max-w-[140px]">{teacher.email}</span>
                        </div>
                      )}
                    </td>

                    {/* Assigned Students */}
                    <td className="px-4 py-3.5 text-center">
                      <Link href={`/teachers/${teacher.id}/students`}>
                        <Badge
                          variant="outline"
                          className="font-mono text-xs hover:bg-[#F1F5F9] cursor-pointer border-[#CBD5E1]"
                        >
                          <Users className="h-3 w-3 mr-1 text-[#829B91]" />
                          {teacher.assigned_students_count || 0}
                        </Badge>
                      </Link>
                    </td>

                    {/* Assigned Competitions */}
                    <td className="px-4 py-3.5 text-center">
                      <Link href={`/teachers/${teacher.id}/competitions`}>
                        <Badge
                          variant="outline"
                          className="font-mono text-xs hover:bg-[#F1F5F9] cursor-pointer border-[#CBD5E1]"
                        >
                          <Trophy className="h-3 w-3 mr-1 text-[#D97706]" />
                          {teacher.assigned_competitions_count || 0}
                        </Badge>
                      </Link>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <Badge
                        variant="secondary"
                        className={`text-[11px] font-medium ${
                          teacher.teacher_status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {teacher.teacher_status}
                      </Badge>
                    </td>

                    {/* Actions Menu */}
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-[#64748B]">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuLabel className="text-xs text-[#94A3B8]">
                            Teacher Actions
                          </DropdownMenuLabel>
                          <DropdownMenuItem asChild>
                            <Link href={`/teachers/${teacher.id}`} className="cursor-pointer">
                              <Eye className="h-4 w-4 mr-2 text-[#829B91]" />
                              View Profile Dossier
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/teachers/${teacher.id}/edit`} className="cursor-pointer">
                              <Edit className="h-4 w-4 mr-2 text-[#64748B]" />
                              Edit Details
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/teachers/${teacher.id}/students`} className="cursor-pointer">
                              <Users className="h-4 w-4 mr-2 text-[#829B91]" />
                              Manage Students
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/teachers/${teacher.id}/competitions`} className="cursor-pointer">
                              <Trophy className="h-4 w-4 mr-2 text-[#D97706]" />
                              Assign Competitions
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleToggleStatus(teacher)}
                            className={
                              teacher.teacher_status === "ACTIVE"
                                ? "text-amber-700 focus:text-amber-700"
                                : "text-emerald-700 focus:text-emerald-700"
                            }
                          >
                            {teacher.teacher_status === "ACTIVE" ? (
                              <>
                                <UserX className="h-4 w-4 mr-2" />
                                Deactivate Profile
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-4 w-4 mr-2" />
                                Activate Profile
                              </>
                            )}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
          <div>
            Showing <span className="font-semibold text-[#1E293B]">{teachers.length}</span> of{" "}
            <span className="font-semibold text-[#1E293B]">{total}</span> teachers
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isPending}
              onClick={() => {
                const prev = page - 1;
                setPage(prev);
                loadTeachers(prev);
              }}
              className="h-7 text-xs border-[#CBD5E1]"
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-1" />
              Previous
            </Button>
            <span className="font-mono text-xs px-2">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isPending}
              onClick={() => {
                const next = page + 1;
                setPage(next);
                loadTeachers(next);
              }}
              className="h-7 text-xs border-[#CBD5E1]"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
