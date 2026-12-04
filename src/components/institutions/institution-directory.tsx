"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  GraduationCap,
  School,
  Search,
  Filter,
  Plus,
  MoreVertical,
  Eye,
  Edit,
  GitBranch,
  CheckCircle2,
  XCircle,
  Download,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  MapPin,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingState } from "@/components/shared/loading-state";
import {
  InstitutionWithBranches,
  InstitutionType,
  InstitutionStatus,
  InstitutionFilterParams,
} from "@/types/institution";
import {
  getInstitutionsAction,
  toggleInstitutionStatusAction,
} from "@/lib/institutions/actions";

interface InstitutionDirectoryProps {
  initialType?: InstitutionType | "ALL";
  lockType?: boolean;
  pageTitle: string;
  pageDescription: string;
}

export function InstitutionDirectory({
  initialType = "ALL",
  lockType = false,
  pageTitle,
  pageDescription,
}: InstitutionDirectoryProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // State
  const [institutions, setInstitutions] = useState<InstitutionWithBranches[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<InstitutionType | "ALL">(initialType);
  const [statusFilter, setStatusFilter] = useState<InstitutionStatus | "ALL">("ALL");
  const [cityFilter, setCityFilter] = useState<string>("ALL");
  const [districtFilter, setDistrictFilter] = useState<string>("ALL");
  const [branchFilter, setBranchFilter] = useState<"ALL" | "YES" | "NO">("ALL");
  const [sortBy, setSortBy] = useState<"name" | "code" | "city" | "created_at">("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Notification Banner
  const [notice, setNotice] = useState<string | null>(null);

  // Debounce query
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
      const res = await getInstitutionsAction({
        query: debouncedQuery,
        type: lockType ? initialType : typeFilter,
        status: statusFilter,
        city: cityFilter,
        district: districtFilter,
        hasBranches: branchFilter,
        sortBy,
        sortOrder,
        page,
        limit: pageSize,
      });

      setInstitutions(res.institutions);
      setTotalCount(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      console.error("Failed to load institutions", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [
    debouncedQuery,
    typeFilter,
    statusFilter,
    cityFilter,
    districtFilter,
    branchFilter,
    sortBy,
    sortOrder,
    page,
    pageSize,
  ]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleStatusToggle = async (ins: InstitutionWithBranches) => {
    const nextStatus: InstitutionStatus =
      ins.institution_status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const confirmMsg =
      nextStatus === "INACTIVE"
        ? `Are you sure you want to deactivate "${ins.institution_name}"? Existing student and registration historical records will be preserved.`
        : `Activate "${ins.institution_name}"?`;

    if (window.confirm(confirmMsg)) {
      startTransition(async () => {
        const res = await toggleInstitutionStatusAction(ins.id, nextStatus);
        if (res.success) {
          showNotice(
            `Institution ${nextStatus === "ACTIVE" ? "activated" : "deactivated"} successfully.`
          );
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
    if (!lockType) setTypeFilter("ALL");
    setStatusFilter("ALL");
    setCityFilter("ALL");
    setDistrictFilter("ALL");
    setBranchFilter("ALL");
    setPage(1);
  };

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Institution ID",
      "Institution Name",
      "Type",
      "City",
      "District",
      "State",
      "Contact Number",
      "Email",
      "Principal Name",
      "Coordinator Name",
      "Coordinator Contact",
      "Branches Count",
      "Status",
      "Created Date",
    ];

    const rows = institutions.map((i) => [
      i.institution_code,
      `"${i.institution_name.replace(/"/g, '""')}"`,
      i.institution_type,
      `"${i.city}"`,
      `"${i.district}"`,
      `"${i.state}"`,
      `"${i.contact_number}"`,
      `"${i.email || ""}"`,
      `"${(i.principal_name || "").replace(/"/g, '""')}"`,
      `"${(i.teacher_coordinator_name || "").replace(/"/g, '""')}"`,
      `"${i.teacher_coordinator_contact || ""}"`,
      i.branches ? i.branches.length : 0,
      i.institution_status,
      i.created_at.split("T")[0],
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Institutions_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotice("Institutions export downloaded successfully.");
  };

  const hasActiveFilters =
    query !== "" ||
    (!lockType && typeFilter !== "ALL") ||
    statusFilter !== "ALL" ||
    cityFilter !== "ALL" ||
    districtFilter !== "ALL" ||
    branchFilter !== "ALL";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title={pageTitle}
        description={pageDescription}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Institutions", href: "/institutions" },
          ...(lockType ? [{ label: pageTitle }] : []),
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
            <Link href="/institutions/branches">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <GitBranch className="h-3.5 w-3.5 text-primary" />
                <span>Branch Directory</span>
              </Button>
            </Link>
            <Link href="/institutions/add">
              <Button size="sm" className="gap-1.5 text-xs shadow-xs">
                <Plus className="h-3.5 w-3.5" />
                <span>Add Institution</span>
              </Button>
            </Link>
          </div>
        }
      />

      {/* Notification Banner */}
      {notice && (
        <div className="rounded-xl bg-soft-green border border-border p-3 flex items-center justify-between text-xs text-[#315B49] shadow-xs animate-in fade-in">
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

      {/* View Switcher Tabs (Only if not locked to single type) */}
      {!lockType && (
        <div className="flex items-center gap-2 border-b border-border pb-3">
          {[
            { id: "ALL", label: "All Institutions", icon: Building2 },
            { id: "SCHOOL", label: "Schools Directory", icon: School },
            { id: "COLLEGE", label: "Colleges Directory", icon: GraduationCap },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setTypeFilter(tab.id as InstitutionType | "ALL");
                  setPage(1);
                }}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? "bg-primary text-white shadow-xs"
                    : "bg-white text-ink-secondary hover:text-ink-primary hover:bg-[#F2F4F2] border border-border"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Search and Filters Card */}
      <Card className="border-border shadow-card bg-white">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <Input
                placeholder="Search by Institution ID, Name, Contact, Email, City or District..."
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

            {/* Quick Sort Dropdown */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] text-ink-secondary font-medium whitespace-nowrap">
                Sort by:
              </span>
              <Select
                value={sortBy}
                onValueChange={(val) => setSortBy(val as "name" | "code" | "city" | "created_at")}
              >
                <SelectTrigger className="w-[140px] text-xs h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created_at">Recently Added</SelectItem>
                  <SelectItem value="name">Institution Name</SelectItem>
                  <SelectItem value="code">Institution Code</SelectItem>
                  <SelectItem value="city">City</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                className="h-8 px-2.5 text-xs text-ink-secondary"
                title="Toggle sort direction"
              >
                {sortOrder === "asc" ? "ASC ↑" : "DESC ↓"}
              </Button>
            </div>
          </div>

          {/* Granular Filter Row */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-ink-secondary uppercase tracking-wider mr-1">
              <Filter className="h-3 w-3" />
              <span>Filters:</span>
            </div>

            {/* Status Filter */}
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val as InstitutionStatus | "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[125px] text-xs h-7">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Active Only</SelectItem>
                <SelectItem value="INACTIVE">Inactive Only</SelectItem>
              </SelectContent>
            </Select>

            {/* Branches Filter */}
            <Select
              value={branchFilter}
              onValueChange={(val) => {
                setBranchFilter(val as "ALL" | "YES" | "NO");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[145px] text-xs h-7">
                <SelectValue placeholder="Branches" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Structure</SelectItem>
                <SelectItem value="YES">Has Multiple Branches</SelectItem>
                <SelectItem value="NO">Standalone Only</SelectItem>
              </SelectContent>
            </Select>

            {/* City Quick Filter */}
            <Select
              value={cityFilter}
              onValueChange={(val) => {
                setCityFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[145px] text-xs h-7">
                <SelectValue placeholder="City" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Cities</SelectItem>
                <SelectItem value="Visakhapatnam">Visakhapatnam</SelectItem>
                <SelectItem value="Kakinada">Kakinada</SelectItem>
                <SelectItem value="Rajamahendravaram">Rajamahendravaram</SelectItem>
                <SelectItem value="Vijayawada">Vijayawada</SelectItem>
                <SelectItem value="Vizianagaram">Vizianagaram</SelectItem>
                <SelectItem value="Anakapalli">Anakapalli</SelectItem>
              </SelectContent>
            </Select>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-7 text-xs text-ink-muted hover:text-ink-primary gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Filters</span>
              </Button>
            )}

            <span className="ml-auto text-[11px] text-ink-muted font-medium">
              Found <strong>{totalCount}</strong> institutions
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Main Table Card */}
      <Card className="border-border shadow-card bg-white overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="py-16">
              <LoadingState label="Loading institution records..." />
            </div>
          ) : institutions.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={Building2}
                title="No institutions found"
                description={
                  hasActiveFilters
                    ? "No institution records match the selected search or filter criteria. Try resetting filters."
                    : "No institutions have been registered yet. Click below to add the first institution."
                }
                actionLabel={hasActiveFilters ? "Reset Filters" : "Add Institution"}
                actionHref={hasActiveFilters ? undefined : "/institutions/add"}
              />
            </div>
          ) : (
            <>
              {/* Mobile / Tablet Card View (Zero Horizontal Scroll) */}
              <div className="lg:hidden divide-y divide-border">
                {institutions.map((ins) => (
                  <div key={ins.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <Link
                          href={`/institutions/${ins.id}`}
                          className="font-mono text-xs font-medium text-primary hover:underline block"
                        >
                          {ins.institution_code}
                        </Link>
                        <Link
                          href={`/institutions/${ins.id}`}
                          className="font-semibold text-sm text-ink-primary hover:text-primary block break-words"
                        >
                          {ins.institution_name}
                        </Link>
                        {ins.principal_name && (
                          <span className="text-[11px] text-ink-muted block">
                            Head: {ins.principal_name}
                          </span>
                        )}
                      </div>
                      <StatusBadge status={ins.institution_status} />
                    </div>

                    <div className="text-xs text-ink-secondary space-y-1.5 bg-[#FAFBF9] rounded-lg p-2.5 border border-border/60">
                      <div className="flex flex-wrap items-center gap-2">
                        {ins.institution_type === "SCHOOL" ? (
                          <Badge
                            variant="secondary"
                            className="bg-soft-blue text-[#2F5472] border-border text-[11px] gap-1 font-medium"
                          >
                            <School className="h-3 w-3" />
                            <span>School</span>
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="bg-soft-peach text-[#7A4B3A] border-border text-[11px] gap-1 font-medium"
                          >
                            <GraduationCap className="h-3 w-3" />
                            <span>College</span>
                          </Badge>
                        )}
                        {ins.has_multiple_branches ? (
                          <Link href={`/institutions/${ins.id}#branches`}>
                            <Badge
                              variant="outline"
                              className="text-[11px] border-border bg-white text-primary gap-1"
                            >
                              <GitBranch className="h-3 w-3" />
                              <span>{ins.branches.length} Branches</span>
                            </Badge>
                          </Link>
                        ) : (
                          <span className="text-[11px] text-ink-muted">Standalone</span>
                        )}
                      </div>
                      <div className="text-ink-primary font-medium">
                        {ins.city}{" "}
                        <span className="text-[11px] text-ink-muted font-normal">
                          ({ins.district}, {ins.state})
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px]">
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-ink-muted shrink-0" />
                          {ins.contact_number}
                        </span>
                        {ins.email && (
                          <span className="flex items-center gap-1 text-ink-muted break-all">
                            <Mail className="h-3 w-3 shrink-0" />
                            {ins.email}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 h-7 text-xs"
                        onClick={() => router.push(`/institutions/${ins.id}`)}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" /> View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 h-7 text-xs"
                        onClick={() => router.push(`/institutions/${ins.id}/edit`)}
                      >
                        <Edit className="h-3.5 w-3.5 mr-1" /> Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className={`h-7 text-xs ${
                          ins.institution_status === "ACTIVE" ? "text-error" : "text-success"
                        }`}
                        onClick={() => handleStatusToggle(ins)}
                      >
                        {ins.institution_status === "ACTIVE" ? "Deactivate" : "Activate"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Fixed-Width Table (Zero Horizontal Scroll) */}
              <div className="hidden lg:block">
                <Table className="w-full table-fixed">
                  <TableHeader>
                    <TableRow className="bg-[#FAFBF9] hover:bg-[#FAFBF9]">
                      <TableHead className="w-[27%] font-semibold text-xs text-ink-primary">
                        Institution & ID
                      </TableHead>
                      <TableHead className="w-[19%] font-semibold text-xs text-ink-primary">
                        Type & Branches
                      </TableHead>
                      <TableHead className="w-[19%] font-semibold text-xs text-ink-primary">
                        Location
                      </TableHead>
                      <TableHead className="w-[25%] font-semibold text-xs text-ink-primary">
                        Contact & Status
                      </TableHead>
                      <TableHead className="w-[10%] text-right font-semibold text-xs text-ink-primary">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {institutions.map((ins) => (
                      <TableRow key={ins.id} className="hover:bg-[#F9FAF8] transition-colors">
                        {/* ID & Name */}
                        <TableCell className="align-top whitespace-normal">
                          <div className="space-y-0.5">
                            <Link
                              href={`/institutions/${ins.id}`}
                              className="font-mono text-[11px] font-medium text-primary hover:underline block"
                            >
                              {ins.institution_code}
                            </Link>
                            <Link
                              href={`/institutions/${ins.id}`}
                              className="font-semibold text-xs text-ink-primary hover:text-primary transition-colors block break-words"
                            >
                              {ins.institution_name}
                            </Link>
                            {ins.principal_name && (
                              <span className="text-[11px] text-ink-muted block break-words">
                                Head: {ins.principal_name}
                              </span>
                            )}
                          </div>
                        </TableCell>

                        {/* Type & Branches */}
                        <TableCell className="align-top whitespace-normal">
                          <div className="space-y-1.5">
                            {ins.institution_type === "SCHOOL" ? (
                              <Badge
                                variant="secondary"
                                className="bg-soft-blue text-[#2F5472] border-border text-[11px] gap-1 font-medium inline-flex"
                              >
                                <School className="h-3 w-3" />
                                <span>School</span>
                              </Badge>
                            ) : (
                              <Badge
                                variant="secondary"
                                className="bg-soft-peach text-[#7A4B3A] border-border text-[11px] gap-1 font-medium inline-flex"
                              >
                                <GraduationCap className="h-3 w-3" />
                                <span>College</span>
                              </Badge>
                            )}
                            <div>
                              {ins.has_multiple_branches ? (
                                <Link href={`/institutions/${ins.id}#branches`}>
                                  <Badge
                                    variant="outline"
                                    className="text-[11px] border-border bg-[#F5F7F5] text-primary hover:bg-soft-green transition-colors gap-1 cursor-pointer inline-flex"
                                  >
                                    <GitBranch className="h-3 w-3" />
                                    <span>{ins.branches.length} Branches</span>
                                  </Badge>
                                </Link>
                              ) : (
                                <span className="text-[11px] text-ink-muted font-normal">
                                  Standalone
                                </span>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        {/* Location */}
                        <TableCell className="align-top whitespace-normal">
                          <div className="space-y-0.5 text-xs text-ink-secondary">
                            <span className="font-medium text-ink-primary block break-words">
                              {ins.city}
                            </span>
                            <span className="text-[11px] text-ink-muted block break-words">
                              {ins.district}, {ins.state}
                            </span>
                          </div>
                        </TableCell>

                        {/* Contact & Status */}
                        <TableCell className="align-top whitespace-normal">
                          <div className="space-y-1.5 text-xs text-ink-secondary">
                            <div className="flex items-center gap-1.5">
                              <Phone className="h-3 w-3 text-ink-muted shrink-0" />
                              <span>{ins.contact_number}</span>
                            </div>
                            {ins.email && (
                              <div className="flex items-start gap-1.5 text-[11px] text-ink-muted">
                                <Mail className="h-3 w-3 shrink-0 mt-0.5" />
                                <span className="break-all">{ins.email}</span>
                              </div>
                            )}
                            <StatusBadge status={ins.institution_status} />
                          </div>
                        </TableCell>

                        {/* Actions Menu */}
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
                            <DropdownMenuContent align="end" className="w-48 text-xs">
                              <DropdownMenuLabel className="text-[10px] uppercase font-bold text-ink-muted">
                                Institution Actions
                              </DropdownMenuLabel>
                              <DropdownMenuItem
                                onClick={() => router.push(`/institutions/${ins.id}`)}
                                className="gap-2 cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5 text-ink-secondary" />
                                <span>View Profile</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => router.push(`/institutions/${ins.id}/edit`)}
                                className="gap-2 cursor-pointer"
                              >
                                <Edit className="h-3.5 w-3.5 text-ink-secondary" />
                                <span>Edit Details</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => router.push(`/institutions/${ins.id}#branches`)}
                                className="gap-2 cursor-pointer"
                              >
                                <GitBranch className="h-3.5 w-3.5 text-primary" />
                                <span>Manage Branches</span>
                              </DropdownMenuItem>

                              <DropdownMenuSeparator />

                              <DropdownMenuItem
                                onClick={() => handleStatusToggle(ins)}
                                className={`gap-2 cursor-pointer ${
                                  ins.institution_status === "ACTIVE"
                                    ? "text-error focus:text-error"
                                    : "text-success focus:text-success"
                                }`}
                              >
                                {ins.institution_status === "ACTIVE" ? (
                                  <>
                                    <XCircle className="h-3.5 w-3.5" />
                                    <span>Deactivate Institution</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>Activate Institution</span>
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
          {!loading && institutions.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-t border-border gap-3 bg-[#FCFDFC]">
              <div className="text-xs text-ink-secondary">
                Showing <strong>{(page - 1) * pageSize + 1}</strong> to{" "}
                <strong>{Math.min(page * pageSize, totalCount)}</strong> of{" "}
                <strong>{totalCount}</strong> institutions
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
