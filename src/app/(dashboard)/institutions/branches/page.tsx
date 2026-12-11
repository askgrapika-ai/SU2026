"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GitBranch,
  Building2,
  Search,
  Filter,
  Plus,
  MoreVertical,
  Edit,
  CheckCircle2,
  XCircle,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Download,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
  InstitutionBranch,
  InstitutionStatus,
  InstitutionWithBranches,
} from "@/types/institution";
import {
  getInstitutionsAction,
  getBranchesAction,
  createBranchAction,
  updateBranchAction,
  toggleBranchStatusAction,
} from "@/lib/institutions/actions";

export default function BranchManagementPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [branches, setBranches] = useState<InstitutionBranch[]>([]);
  const [institutions, setInstitutions] = useState<InstitutionWithBranches[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getInstitutionsAction({ limit: 500 })
      .then((res) => setInstitutions(res.institutions || []))
      .catch(() => {});
  }, []);

  // Filters
  const [query, setQuery] = useState("");
  const [institutionFilter, setInstitutionFilter] = useState("ALL");
  const [cityFilter, setCityFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<InstitutionStatus | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Notice Banner
  const [notice, setNotice] = useState<string | null>(null);

  // Add Branch Dialog
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedParentId, setSelectedParentId] = useState("");
  const [newBranchName, setNewBranchName] = useState("");
  const [newBranchAddress, setNewBranchAddress] = useState("");
  const [newBranchCity, setNewBranchCity] = useState("Visakhapatnam");
  const [newBranchDistrict, setNewBranchDistrict] = useState("Visakhapatnam");
  const [newBranchContact, setNewBranchContact] = useState("");
  const [newBranchHead, setNewBranchHead] = useState("");
  const [addSubmitting, setAddSubmitting] = useState(false);

  // Edit Branch Dialog
  const [editBranch, setEditBranch] = useState<InstitutionBranch | null>(null);
  const [editName, setEditName] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editDistrict, setEditDistrict] = useState("");
  const [editContact, setEditContact] = useState("");
  const [editHead, setEditHead] = useState("");
  const [editSubmitting, setEditSubmitting] = useState(false);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getBranchesAction({
        query,
        institutionId: institutionFilter,
        city: cityFilter,
        status: statusFilter,
        page,
        limit: pageSize,
      });
      setBranches(res.branches);
      setTotalCount(res.total);
      setTotalPages(res.totalPages);
    } catch {
      console.error("Failed to load branches");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [query, institutionFilter, cityFilter, statusFilter, page, pageSize]);

  // Create Branch Submit
  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParentId || !newBranchName.trim()) {
      alert("Please select a parent institution and provide a branch name.");
      return;
    }
    setAddSubmitting(true);
    try {
      const res = await createBranchAction(selectedParentId, {
        institution_id: selectedParentId,
        branch_name: newBranchName,
        branch_address: newBranchAddress,
        city: newBranchCity,
        district: newBranchDistrict,
        contact_number: newBranchContact,
        branch_head_name: newBranchHead,
      });

      if (res.success) {
        showNotice(`Branch "${newBranchName}" created successfully.`);
        setAddModalOpen(false);
        setNewBranchName("");
        setNewBranchAddress("");
        setNewBranchContact("");
        setNewBranchHead("");
        loadData();
      } else {
        alert(res.error || "Failed to create branch.");
      }
    } catch {
      alert("Error adding branch.");
    } finally {
      setAddSubmitting(false);
    }
  };

  // Open Edit Branch Modal
  const handleOpenEdit = (b: InstitutionBranch) => {
    setEditBranch(b);
    setEditName(b.branch_name);
    setEditAddress(b.branch_address || "");
    setEditCity(b.city);
    setEditDistrict(b.district);
    setEditContact(b.contact_number || "");
    setEditHead(b.branch_head_name || "");
  };

  // Submit Edit Branch
  const handleUpdateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editBranch || !editName.trim()) return;
    setEditSubmitting(true);
    try {
      const res = await updateBranchAction(editBranch.id, {
        branch_name: editName,
        branch_address: editAddress,
        city: editCity,
        district: editDistrict,
        contact_number: editContact,
        branch_head_name: editHead,
      });

      if (res.success) {
        showNotice(`Branch "${editName}" updated successfully.`);
        setEditBranch(null);
        loadData();
      } else {
        alert(res.error || "Failed to update branch.");
      }
    } catch {
      alert("Error updating branch.");
    } finally {
      setEditSubmitting(false);
    }
  };

  // Toggle Branch Status
  const handleToggleStatus = async (b: InstitutionBranch) => {
    const nextStatus: InstitutionStatus =
      b.branch_status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const msg =
      nextStatus === "INACTIVE"
        ? `Deactivate branch "${b.branch_name}"? Historical student and registration records will be preserved.`
        : `Activate branch "${b.branch_name}"?`;

    if (window.confirm(msg)) {
      startTransition(async () => {
        const res = await toggleBranchStatusAction(b.id, nextStatus);
        if (res.success) {
          showNotice(`Branch marked as ${nextStatus}.`);
          loadData();
        } else {
          alert(res.error || "Failed to update branch status.");
        }
      });
    }
  };

  const handleResetFilters = () => {
    setQuery("");
    setInstitutionFilter("ALL");
    setCityFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Branch ID",
      "Branch Name",
      "Parent Institution",
      "City",
      "District",
      "Address",
      "Contact Number",
      "Branch Head",
      "Status",
      "Created Date",
    ];

    const rows = branches.map((b) => [
      b.branch_code,
      `"${b.branch_name.replace(/"/g, '""')}"`,
      `"${(b.institution_name || "").replace(/"/g, '""')}"`,
      `"${b.city}"`,
      `"${b.district}"`,
      `"${(b.branch_address || "").replace(/"/g, '""')}"`,
      `"${b.contact_number || ""}"`,
      `"${(b.branch_head_name || "").replace(/"/g, '""')}"`,
      b.branch_status,
      b.created_at.split("T")[0],
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Branches_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotice("Branches export downloaded successfully.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Branch Management"
        description="Oversee multi-branch networks, regional campuses, and affiliated centers."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Institutions", href: "/institutions" },
          { label: "Branches" },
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
            <Button
              size="sm"
              onClick={() => {
                if (institutions.length > 0) {
                  setSelectedParentId(institutions[0].id);
                }
                setAddModalOpen(true);
              }}
              className="gap-1.5 text-xs shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Branch</span>
            </Button>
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

      {/* Search & Filter Bar */}
      <Card className="border-border shadow-card bg-white">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <Input
                placeholder="Search branches by code, name, parent institution, city or head..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                className="pl-9 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Institution Filter */}
              <Select
                value={institutionFilter}
                onValueChange={(val) => {
                  setInstitutionFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-[180px] text-xs h-8">
                  <SelectValue placeholder="Parent Institution" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Parent Institutions</SelectItem>
                  {institutions.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.institution_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* City Filter */}
              <Select
                value={cityFilter}
                onValueChange={(val) => {
                  setCityFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-[140px] text-xs h-8">
                  <SelectValue placeholder="City" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Cities</SelectItem>
                  <SelectItem value="Visakhapatnam">Visakhapatnam</SelectItem>
                  <SelectItem value="Kakinada">Kakinada</SelectItem>
                  <SelectItem value="Rajamahendravaram">Rajamahendravaram</SelectItem>
                  <SelectItem value="Vijayawada">Vijayawada</SelectItem>
                </SelectContent>
              </Select>

              {/* Status Filter */}
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val as InstitutionStatus | "ALL");
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-[120px] text-xs h-8">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="INACTIVE">Inactive</SelectItem>
                </SelectContent>
              </Select>

              {(query || institutionFilter !== "ALL" || cityFilter !== "ALL" || statusFilter !== "ALL") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-8 text-xs text-ink-muted hover:text-ink-primary gap-1"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Branches Table */}
      <Card className="border-border shadow-card bg-white overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="py-16">
              <LoadingState label="Loading branch records..." />
            </div>
          ) : branches.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={GitBranch}
                title="No branches found"
                description="No campus branches match the selected criteria."
                actionLabel="Add Branch"
                onAction={() => setAddModalOpen(true)}
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="w-[130px] font-semibold text-xs text-ink-primary">
                    Branch ID
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-ink-primary">
                    Branch Name
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-ink-primary">
                    Parent Institution
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-ink-primary">
                    Location
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-ink-primary">
                    Contact & Head
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-ink-primary text-center">
                    Status
                  </TableHead>
                  <TableHead className="w-[70px] text-right font-semibold text-xs text-ink-primary">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {branches.map((b) => (
                  <TableRow key={b.id} className="hover:bg-[#FAFBF9]">
                    <TableCell className="font-mono text-xs font-semibold text-primary">
                      {b.branch_code}
                    </TableCell>
                    <TableCell>
                      <span className="font-semibold text-xs text-ink-primary block">
                        {b.branch_name}
                      </span>
                      {b.branch_address && (
                        <span className="text-[11px] text-ink-muted block truncate max-w-[220px]">
                          {b.branch_address}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/institutions/${b.institution_id}`}
                        className="text-xs text-ink-primary font-medium hover:text-primary transition-colors flex items-center gap-1 group"
                      >
                        <Building2 className="h-3 w-3 text-ink-muted group-hover:text-primary shrink-0" />
                        <span className="truncate max-w-[220px]">
                          {b.institution_name || "View Parent Institution"}
                        </span>
                        <ExternalLink className="h-2.5 w-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-0.5 text-xs text-ink-secondary">
                        <span className="font-medium text-ink-primary block">{b.city}</span>
                        <span className="text-[11px] text-ink-muted block">{b.district}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-0.5 text-xs">
                        {b.contact_number && (
                          <div className="flex items-center gap-1 font-mono text-ink-secondary">
                            <Phone className="h-2.5 w-2.5 text-ink-muted" />
                            <span>{b.contact_number}</span>
                          </div>
                        )}
                        {b.branch_head_name && (
                          <span className="text-[11px] text-ink-muted block">
                            Head: {b.branch_head_name}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <StatusBadge status={b.branch_status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="text-xs">
                          <DropdownMenuItem
                            onClick={() => handleOpenEdit(b)}
                            className="gap-2 cursor-pointer"
                          >
                            <Edit className="h-3.5 w-3.5 text-ink-secondary" />
                            <span>Edit Branch</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleToggleStatus(b)}
                            className={`gap-2 cursor-pointer ${
                              b.branch_status === "ACTIVE" ? "text-error" : "text-success"
                            }`}
                          >
                            {b.branch_status === "ACTIVE" ? (
                              <>
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Deactivate Branch</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Activate Branch</span>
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
          )}

          {/* Pagination */}
          {!loading && branches.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-t border-border gap-3 bg-[#FCFDFC]">
              <div className="text-xs text-ink-secondary">
                Showing <strong>{(page - 1) * pageSize + 1}</strong> to{" "}
                <strong>{Math.min(page * pageSize, totalCount)}</strong> of{" "}
                <strong>{totalCount}</strong> branches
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
                <span className="text-xs text-ink-secondary px-2">
                  Page {page} of {totalPages}
                </span>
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

      {/* DIALOG: ADD BRANCH */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-primary" />
              <span>Add New Campus Branch</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Every branch must belong to an existing parent institution master record.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBranch} className="space-y-3.5 py-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink-primary">
                Parent Institution *
              </label>
              <Select
                value={selectedParentId}
                onValueChange={setSelectedParentId}
              >
                <SelectTrigger className="text-xs h-9">
                  <SelectValue placeholder="Select Parent Institution" />
                </SelectTrigger>
                <SelectContent>
                  {institutions.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.institution_name} ({i.institution_code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink-primary">
                Branch Campus Name *
              </label>
              <Input
                required
                placeholder="e.g. Gajuwaka Campus, Madhurawada Branch"
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">City</label>
                <Input
                  value={newBranchCity}
                  onChange={(e) => setNewBranchCity(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">District</label>
                <Input
                  value={newBranchDistrict}
                  onChange={(e) => setNewBranchDistrict(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-ink-secondary">
                Branch Address / Campus Location
              </label>
              <Input
                placeholder="Street address or area"
                value={newBranchAddress}
                onChange={(e) => setNewBranchAddress(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">
                  Contact Number
                </label>
                <Input
                  placeholder="e.g. 0891-2517892"
                  value={newBranchContact}
                  onChange={(e) => setNewBranchContact(e.target.value)}
                  className="text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">
                  Branch Head / In-charge
                </label>
                <Input
                  placeholder="Name of head"
                  value={newBranchHead}
                  onChange={(e) => setNewBranchHead(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddModalOpen(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={addSubmitting}
                className="text-xs"
              >
                {addSubmitting ? "Saving..." : "Save Branch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: EDIT BRANCH */}
      {editBranch && (
        <Dialog open={!!editBranch} onOpenChange={() => setEditBranch(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Edit className="h-4 w-4 text-primary" />
                <span>Edit Branch Details</span>
              </DialogTitle>
              <DialogDescription className="text-xs">
                Branch Code: <strong className="font-mono">{editBranch.branch_code}</strong> (Immutable)
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleUpdateBranch} className="space-y-3.5 py-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-ink-primary">
                  Branch Campus Name *
                </label>
                <Input
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink-secondary">City</label>
                  <Input
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink-secondary">District</label>
                  <Input
                    value={editDistrict}
                    onChange={(e) => setEditDistrict(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">
                  Address
                </label>
                <Input
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink-secondary">
                    Contact Number
                  </label>
                  <Input
                    value={editContact}
                    onChange={(e) => setEditContact(e.target.value)}
                    className="text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink-secondary">
                    Branch Head
                  </label>
                  <Input
                    value={editHead}
                    onChange={(e) => setEditHead(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditBranch(null)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={editSubmitting}
                  className="text-xs"
                >
                  {editSubmitting ? "Updating..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
