"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  Search,
  Filter,
  Plus,
  MoreVertical,
  Eye,
  Edit,
  CheckCircle2,
  XCircle,
  Download,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Phone,
  Building2,
  GraduationCap,
  School,
  FileText,
  AlertCircle,
  Tag,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingState } from "@/components/shared/loading-state";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Student,
  StudentStatus,
  StudentCategoryCode,
} from "@/types/student";
import { InstitutionType } from "@/types/institution";
import {
  getStudentsAction,
  toggleStudentStatusAction,
} from "@/lib/students/actions";
import { getInstitutionsAction } from "@/lib/institutions/actions";
import { InstitutionWithBranches } from "@/types/institution";
import { INITIAL_CLASSES, INITIAL_CATEGORIES } from "@/lib/students/store";

interface StudentDirectoryProps {
  initialCategory?: StudentCategoryCode | "ALL";
  pageTitle?: string;
  pageDescription?: string;
}

export function StudentDirectory({
  initialCategory = "ALL",
  pageTitle = "Student Management",
  pageDescription = "Central student master catalog with permanent Student IDs, automatic category mapping, and institutional links.",
}: StudentDirectoryProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [students, setStudents] = useState<Student[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [institutions, setInstitutions] = useState<InstitutionWithBranches[]>([]);

  useEffect(() => {
    getInstitutionsAction({ limit: 500 })
      .then((res) => setInstitutions(res.institutions || []))
      .catch(() => {});
  }, []);

  // Filters
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<StudentCategoryCode | "ALL">(initialCategory);
  const [institutionFilter, setInstitutionFilter] = useState<string>("ALL");
  const [institutionTypeFilter, setInstitutionTypeFilter] = useState<InstitutionType | "ALL">("ALL");
  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<StudentStatus | "ALL">("ALL");
  const [sortBy, setSortBy] = useState<"name" | "code" | "institution" | "class" | "created_at">("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Notification Banner
  const [notice, setNotice] = useState<string | null>(null);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [query]);

  // Load Data
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getStudentsAction({
        query: debouncedQuery,
        categoryCode: categoryFilter,
        institutionId: institutionFilter,
        institutionType: institutionTypeFilter,
        classId: classFilter,
        status: statusFilter,
        sortBy,
        sortOrder,
        page,
        limit: pageSize,
      });

      setStudents(res.students);
      setTotalCount(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      console.error("Failed to load students", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [
    debouncedQuery,
    categoryFilter,
    institutionFilter,
    institutionTypeFilter,
    classFilter,
    statusFilter,
    sortBy,
    sortOrder,
    page,
    pageSize,
  ]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleStatusToggle = async (s: Student) => {
    const nextStatus: StudentStatus =
      s.student_status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const confirmMsg =
      nextStatus === "INACTIVE"
        ? `Are you sure you want to deactivate student "${s.student_name}" (${s.student_code})? All historical data will be preserved.`
        : `Activate student "${s.student_name}"?`;

    if (window.confirm(confirmMsg)) {
      startTransition(async () => {
        const res = await toggleStudentStatusAction(s.id, nextStatus);
        if (res.success) {
          showNotice(`Student marked as ${nextStatus}.`);
          loadData();
        } else {
          alert(res.error || "Failed to update status.");
        }
      });
    }
  };

  const handleResetFilters = () => {
    setQuery("");
    setDebouncedQuery("");
    setCategoryFilter("ALL");
    setInstitutionFilter("ALL");
    setInstitutionTypeFilter("ALL");
    setClassFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Student ID",
      "Student Name",
      "Institution Name",
      "Institution Code",
      "Type",
      "Branch",
      "Class",
      "Section",
      "Category Code",
      "Category Name",
      "Parent Phone",
      "Parent Name",
      "Institution Contact",
      "Email",
      "Gender",
      "Status",
      "Registered Date",
    ];

    const rows = students.map((s) => [
      s.student_code,
      `"${s.student_name.replace(/"/g, '""')}"`,
      `"${s.institution_name.replace(/"/g, '""')}"`,
      s.institution_code,
      s.institution_type,
      `"${(s.branch_name || "Standalone").replace(/"/g, '""')}"`,
      `"${s.class_name}"`,
      `"${s.section || ""}"`,
      s.category_code,
      `"${s.category_name}"`,
      `"${s.parent_phone}"`,
      `"${(s.parent_guardian_name || "").replace(/"/g, '""')}"`,
      `"${s.institution_contact_number}"`,
      `"${s.email || ""}"`,
      s.gender || "",
      s.student_status,
      s.created_at.split("T")[0],
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Students_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotice(`Exported ${rows.length} student records.`);
  };

  const hasActiveFilters =
    query !== "" ||
    categoryFilter !== "ALL" ||
    institutionFilter !== "ALL" ||
    institutionTypeFilter !== "ALL" ||
    classFilter !== "ALL" ||
    statusFilter !== "ALL";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title={pageTitle}
        description={pageDescription}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Students", href: "/students" },
          ...(categoryFilter !== "ALL" ? [{ label: `Category: ${categoryFilter}` }] : []),
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="gap-1.5 text-xs"
            >
              <Download className="h-3.5 w-3.5 text-ink-secondary" />
              <span>Export CSV</span>
            </Button>
            <Link href="/students/reports">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <FileText className="h-3.5 w-3.5 text-primary" />
                <span>Reports</span>
              </Button>
            </Link>
            <Link href="/students/add">
              <Button size="sm" className="gap-1.5 text-xs shadow-xs">
                <Plus className="h-3.5 w-3.5" />
                <span>Add Student</span>
              </Button>
            </Link>
          </div>
        }
      />

      {/* Notice Banner */}
      {notice && (
        <div className="rounded-xl bg-soft-green border border-border p-3 flex items-center justify-between text-xs text-[#315B49] shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#426C5B]" />
            <span>{notice}</span>
          </div>
          <button
            onClick={() => setNotice(null)}
            className="text-xs text-[#426C5B] hover:underline font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* CATEGORY VIEWS TABS */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        <button
          onClick={() => {
            setCategoryFilter("ALL");
            setPage(1);
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            categoryFilter === "ALL"
              ? "bg-primary text-white shadow-xs"
              : "bg-white text-ink-secondary hover:text-ink-primary hover:bg-[#F2F4F2] border border-border"
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>All Students</span>
        </button>

        {INITIAL_CATEGORIES.map((cat) => {
          const isActive = categoryFilter === cat.category_code;
          return (
            <button
              key={cat.id}
              onClick={() => {
                setCategoryFilter(cat.category_code);
                setPage(1);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? "bg-primary text-white shadow-xs"
                  : "bg-white text-ink-secondary hover:text-ink-primary hover:bg-[#F2F4F2] border border-border"
              }`}
            >
              <Tag className="h-3 w-3" />
              <span>{cat.category_name}</span>
              <span className="text-[10px] opacity-75 font-mono">({cat.category_code})</span>
            </button>
          );
        })}
      </div>

      {/* SEARCH AND FILTERS */}
      <Card className="border-border shadow-card bg-white">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <Input
                placeholder="Search students by Student ID, Name, Institution, Parent Phone, or Contact..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9 text-xs"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink-muted hover:text-ink-primary"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Sort Controls */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] text-ink-secondary font-medium whitespace-nowrap">
                Sort by:
              </span>
              <Select
                value={sortBy}
                onValueChange={(val) => setSortBy(val as typeof sortBy)}
              >
                <SelectTrigger className="w-[140px] text-xs h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created_at">Recently Enrolled</SelectItem>
                  <SelectItem value="name">Student Name</SelectItem>
                  <SelectItem value="code">Student ID</SelectItem>
                  <SelectItem value="institution">Institution</SelectItem>
                  <SelectItem value="class">Class</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                className="h-8 px-2.5 text-xs text-ink-secondary"
                title="Toggle sort order"
              >
                {sortOrder === "asc" ? "ASC ↑" : "DESC ↓"}
              </Button>
            </div>
          </div>

          {/* Granular Filters Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-ink-secondary uppercase tracking-wider mr-1">
              <Filter className="h-3 w-3" />
              <span>Filters:</span>
            </div>

            {/* Institution Filter */}
            <Select
              value={institutionFilter}
              onValueChange={(val) => {
                setInstitutionFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[180px] text-xs h-7">
                <SelectValue placeholder="Institution" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Institutions ({institutions.length})</SelectItem>
                {institutions.map((i) => (
                  <SelectItem key={i.id} value={i.id}>
                    {i.institution_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Institution Type Filter */}
            <Select
              value={institutionTypeFilter}
              onValueChange={(val) => {
                setInstitutionTypeFilter(val as InstitutionType | "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[130px] text-xs h-7">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Types</SelectItem>
                <SelectItem value="SCHOOL">Schools Only</SelectItem>
                <SelectItem value="COLLEGE">Colleges Only</SelectItem>
              </SelectContent>
            </Select>

            {/* Class Filter */}
            <Select
              value={classFilter}
              onValueChange={(val) => {
                setClassFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[150px] text-xs h-7">
                <SelectValue placeholder="Class / Grade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Classes</SelectItem>
                {INITIAL_CLASSES.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.class_name} ({c.category_code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Status Filter */}
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val as StudentStatus | "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[120px] text-xs h-7">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-7 text-xs text-ink-muted hover:text-ink-primary gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </Button>
            )}

            <span className="ml-auto text-[11px] text-ink-muted font-medium">
              Found <strong>{totalCount}</strong> master students
            </span>
          </div>
        </CardContent>
      </Card>

      {/* MAIN STUDENTS TABLE */}
      <Card className="border-border shadow-card bg-white overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="py-16">
              <LoadingState label="Loading student catalog records..." />
            </div>
          ) : students.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={Users}
                title="No students found"
                description={
                  hasActiveFilters
                    ? "No student master records match the selected search or filter criteria. Try resetting filters."
                    : "No students registered yet. Click 'Add Student' to enroll the first student."
                }
                actionLabel={hasActiveFilters ? "Reset Filters" : "Add Student"}
                actionHref={hasActiveFilters ? undefined : "/students/add"}
              />
            </div>
          ) : (
            <>
              {/* Mobile / Tablet Card View (Zero Horizontal Scroll) */}
              <div className="lg:hidden divide-y divide-border">
                {students.map((s) => (
                  <div key={s.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <Link
                          href={`/students/${s.id}`}
                          className="font-mono text-xs font-semibold text-primary hover:underline block"
                        >
                          {s.student_code}
                        </Link>
                        <Link
                          href={`/students/${s.id}`}
                          className="font-semibold text-sm text-ink-primary hover:text-primary block break-words"
                        >
                          {s.student_name}
                        </Link>
                        {s.parent_guardian_name && (
                          <span className="text-[11px] text-ink-muted block">
                            Parent: {s.parent_guardian_name}
                          </span>
                        )}
                      </div>
                      <StatusBadge status={s.student_status} />
                    </div>

                    <div className="text-xs text-ink-secondary space-y-1 bg-[#FAFBF9] rounded-lg p-2.5 border border-border/60">
                      <Link
                        href={`/institutions/${s.institution_id}`}
                        className="font-medium text-ink-primary hover:text-primary block break-words"
                      >
                        {s.institution_name}
                      </Link>
                      <div className="flex items-center gap-1 text-[11px] text-ink-muted">
                        {s.institution_type === "SCHOOL" ? (
                          <School className="h-3 w-3 text-[#2F5472] shrink-0" />
                        ) : (
                          <GraduationCap className="h-3 w-3 text-[#7A4B3A] shrink-0" />
                        )}
                        <span className="break-words">
                          {s.branch_name ? s.branch_name : "Standalone Campus"}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="font-semibold text-ink-primary">
                          {s.class_name}
                          {s.section ? ` (${s.section})` : ""}
                        </span>
                        <Badge
                          variant="secondary"
                          className="text-[11px] font-medium border-border gap-1 bg-[#F5F8F6] text-[#315B49]"
                        >
                          <Tag className="h-2.5 w-2.5 text-primary shrink-0" />
                          <span>{s.category_code}</span>
                        </Badge>
                        <span className="flex items-center gap-1 font-mono text-ink-secondary">
                          <Phone className="h-3 w-3 text-ink-muted shrink-0" />
                          {s.parent_phone}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 h-7 text-xs"
                        onClick={() => router.push(`/students/${s.id}`)}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" /> View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 h-7 text-xs"
                        onClick={() => router.push(`/students/${s.id}/edit`)}
                      >
                        <Edit className="h-3.5 w-3.5 mr-1" /> Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className={`h-7 text-xs ${
                          s.student_status === "ACTIVE" ? "text-error" : "text-success"
                        }`}
                        onClick={() => handleStatusToggle(s)}
                      >
                        {s.student_status === "ACTIVE" ? "Deactivate" : "Activate"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Fixed-Width Table (Zero Horizontal Scroll) */}
              <div className="hidden lg:block">
                <Table className="w-full table-fixed">
                  <TableHeader>
                    <TableRow className="bg-[#FAFBF9]">
                      <TableHead className="w-[24%] font-semibold text-xs text-ink-primary">
                        Student & ID
                      </TableHead>
                      <TableHead className="w-[26%] font-semibold text-xs text-ink-primary">
                        Institution & Branch
                      </TableHead>
                      <TableHead className="w-[20%] font-semibold text-xs text-ink-primary">
                        Class & Category
                      </TableHead>
                      <TableHead className="w-[20%] font-semibold text-xs text-ink-primary">
                        Contact & Status
                      </TableHead>
                      <TableHead className="w-[10%] text-right font-semibold text-xs text-ink-primary">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((s) => (
                      <TableRow key={s.id} className="hover:bg-[#F9FAF8] transition-colors">
                        {/* Student ID & Name */}
                        <TableCell className="align-top whitespace-normal">
                          <div className="space-y-0.5">
                            <Link
                              href={`/students/${s.id}`}
                              className="font-mono text-[11px] font-semibold text-primary hover:underline block"
                            >
                              {s.student_code}
                            </Link>
                            <Link
                              href={`/students/${s.id}`}
                              className="font-semibold text-xs text-ink-primary hover:text-primary transition-colors block break-words"
                            >
                              {s.student_name}
                            </Link>
                            {s.parent_guardian_name && (
                              <span className="text-[11px] text-ink-muted block break-words">
                                Parent: {s.parent_guardian_name}
                              </span>
                            )}
                          </div>
                        </TableCell>

                        {/* Institution & Branch */}
                        <TableCell className="align-top whitespace-normal">
                          <div className="space-y-0.5 text-xs">
                            <Link
                              href={`/institutions/${s.institution_id}`}
                              className="font-medium text-ink-primary hover:text-primary block break-words"
                            >
                              {s.institution_name}
                            </Link>
                            <div className="flex items-start gap-1 text-[11px] text-ink-muted">
                              {s.institution_type === "SCHOOL" ? (
                                <School className="h-2.5 w-2.5 text-[#2F5472] shrink-0 mt-0.5" />
                              ) : (
                                <GraduationCap className="h-2.5 w-2.5 text-[#7A4B3A] shrink-0 mt-0.5" />
                              )}
                              <span className="break-words">
                                {s.branch_name ? s.branch_name : "Standalone Campus"}
                              </span>
                            </div>
                          </div>
                        </TableCell>

                        {/* Class & Category */}
                        <TableCell className="align-top whitespace-normal">
                          <div className="space-y-1 text-xs">
                            <div>
                              <span className="font-semibold text-ink-primary">
                                {s.class_name}
                              </span>
                              {s.section && (
                                <span className="text-[11px] text-ink-muted font-mono ml-1">
                                  ({s.section})
                                </span>
                              )}
                            </div>
                            <Badge
                              variant="secondary"
                              className="text-[11px] font-medium border-border gap-1 bg-[#F5F8F6] text-[#315B49] inline-flex"
                            >
                              <Tag className="h-2.5 w-2.5 text-primary shrink-0" />
                              <span>{s.category_code}</span>
                              <span className="text-[10px] text-ink-muted">({s.category_name})</span>
                            </Badge>
                          </div>
                        </TableCell>

                        {/* Parent Phone & Status */}
                        <TableCell className="align-top whitespace-normal">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1 text-xs font-mono text-ink-secondary">
                              <Phone className="h-3 w-3 text-ink-muted shrink-0" />
                              <span>{s.parent_phone}</span>
                            </div>
                            <StatusBadge status={s.student_status} />
                          </div>
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="text-right align-top">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-ink-secondary hover:text-ink-primary"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="text-xs w-44">
                              <DropdownMenuLabel className="text-[10px] font-bold text-ink-muted uppercase">
                                Student Actions
                              </DropdownMenuLabel>
                              <DropdownMenuItem
                                onClick={() => router.push(`/students/${s.id}`)}
                                className="gap-2 cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5 text-ink-secondary" />
                                <span>View Profile</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => router.push(`/students/${s.id}/edit`)}
                                className="gap-2 cursor-pointer"
                              >
                                <Edit className="h-3.5 w-3.5 text-ink-secondary" />
                                <span>Edit Details</span>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleStatusToggle(s)}
                                className={`gap-2 cursor-pointer ${
                                  s.student_status === "ACTIVE"
                                    ? "text-error focus:text-error"
                                    : "text-success focus:text-success"
                                }`}
                              >
                                {s.student_status === "ACTIVE" ? (
                                  <>
                                    <XCircle className="h-3.5 w-3.5" />
                                    <span>Deactivate Student</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>Activate Student</span>
                                  </>
                                )}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}

          {/* Pagination Footer */}
          {!loading && students.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-t border-border gap-3 bg-[#FCFDFC]">
              <div className="text-xs text-ink-secondary">
                Showing <strong>{(page - 1) * pageSize + 1}</strong> to{" "}
                <strong>{Math.min(page * pageSize, totalCount)}</strong> of{" "}
                <strong>{totalCount}</strong> students
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="h-8 px-2.5 text-xs gap-1"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const pNum = idx + 1;
                    return (
                      <button
                        key={pNum}
                        onClick={() => setPage(pNum)}
                        className={`h-7 w-7 rounded-md text-xs font-medium transition-colors ${
                          pNum === page
                            ? "bg-primary text-white"
                            : "text-ink-secondary hover:bg-soft-green hover:text-ink-primary"
                        }`}
                      >
                        {pNum}
                      </button>
                    );
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="h-8 px-2.5 text-xs gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
