"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  GraduationCap,
  School,
  ArrowLeft,
  Edit,
  GitBranch,
  Plus,
  Phone,
  Mail,
  MapPin,
  User,
  CheckCircle2,
  XCircle,
  Clock,
  Activity,
  BarChart3,
  Users,
  Award,
  Layers,
  AlertCircle,
  MoreVertical,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingState } from "@/components/shared/loading-state";
import { EmptyState } from "@/components/shared/empty-state";
import {
  InstitutionWithBranches,
  InstitutionBranch,
  InstitutionStatus,
} from "@/types/institution";
import { ActivityLog } from "@/types/auth";
import {
  getInstitutionByIdAction,
  toggleInstitutionStatusAction,
  createBranchAction,
  updateBranchAction,
  toggleBranchStatusAction,
} from "@/lib/institutions/actions";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";

export default function InstitutionProfilePage() {
  const params = useParams();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const idOrCode = params.id as string;

  const [institution, setInstitution] = useState<InstitutionWithBranches | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add Branch Dialog State
  const [addBranchOpen, setAddBranchOpen] = useState(false);
  const [branchName, setBranchName] = useState("");
  const [branchAddress, setBranchAddress] = useState("");
  const [branchCity, setBranchCity] = useState("");
  const [branchDistrict, setBranchDistrict] = useState("");
  const [branchContact, setBranchContact] = useState("");
  const [branchHead, setBranchHead] = useState("");
  const [branchSubmitting, setBranchSubmitting] = useState(false);

  // Edit Branch Dialog State
  const [editBranch, setEditBranch] = useState<InstitutionBranch | null>(null);
  const [editBranchName, setEditBranchName] = useState("");
  const [editBranchAddress, setEditBranchAddress] = useState("");
  const [editBranchCity, setEditBranchCity] = useState("");
  const [editBranchDistrict, setEditBranchDistrict] = useState("");
  const [editBranchContact, setEditBranchContact] = useState("");
  const [editBranchHead, setEditBranchHead] = useState("");
  const [editBranchSubmitting, setEditBranchSubmitting] = useState(false);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getInstitutionByIdAction(idOrCode);
      if (res.success && res.institution) {
        setInstitution(res.institution);
        setBranchCity(res.institution.city);
        setBranchDistrict(res.institution.district);
      } else {
        setError(res.error || "Institution not found.");
      }
    } catch {
      setError("An unexpected error occurred while loading institution profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [idOrCode]);

  // Toggle Institution Status
  const handleToggleStatus = async () => {
    if (!institution) return;
    const nextStatus: InstitutionStatus =
      institution.institution_status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const confirmMsg =
      nextStatus === "INACTIVE"
        ? `Are you sure you want to deactivate ${institution.institution_name}? Associated records will be preserved.`
        : `Activate ${institution.institution_name}?`;

    if (window.confirm(confirmMsg)) {
      startTransition(async () => {
        const res = await toggleInstitutionStatusAction(institution.id, nextStatus);
        if (res.success) {
          showNotice(`Institution marked as ${nextStatus}.`);
          loadData();
        } else {
          alert(res.error || "Failed to update status.");
        }
      });
    }
  };

  // Add Branch
  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!institution || !branchName.trim()) return;
    setBranchSubmitting(true);

    try {
      const res = await createBranchAction(institution.id, {
        institution_id: institution.id,
        branch_name: branchName,
        branch_address: branchAddress,
        city: branchCity || institution.city,
        district: branchDistrict || institution.district,
        contact_number: branchContact,
        branch_head_name: branchHead,
      });

      if (res.success) {
        showNotice(`Branch "${branchName}" created successfully.`);
        setAddBranchOpen(false);
        setBranchName("");
        setBranchAddress("");
        setBranchContact("");
        setBranchHead("");
        loadData();
      } else {
        alert(res.error || "Failed to create branch.");
      }
    } catch {
      alert("Error adding branch.");
    } finally {
      setBranchSubmitting(false);
    }
  };

  // Open Edit Branch Dialog
  const handleOpenEditBranch = (b: InstitutionBranch) => {
    setEditBranch(b);
    setEditBranchName(b.branch_name);
    setEditBranchAddress(b.branch_address || "");
    setEditBranchCity(b.city);
    setEditBranchDistrict(b.district);
    setEditBranchContact(b.contact_number || "");
    setEditBranchHead(b.branch_head_name || "");
  };

  // Update Branch
  const handleUpdateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editBranch || !editBranchName.trim()) return;
    setEditBranchSubmitting(true);

    try {
      const res = await updateBranchAction(editBranch.id, {
        branch_name: editBranchName,
        branch_address: editBranchAddress,
        city: editBranchCity,
        district: editBranchDistrict,
        contact_number: editBranchContact,
        branch_head_name: editBranchHead,
      });

      if (res.success) {
        showNotice(`Branch "${editBranchName}" updated successfully.`);
        setEditBranch(null);
        loadData();
      } else {
        alert(res.error || "Failed to update branch.");
      }
    } catch {
      alert("Error updating branch.");
    } finally {
      setEditBranchSubmitting(false);
    }
  };

  // Toggle Branch Status
  const handleToggleBranchStatus = async (b: InstitutionBranch) => {
    const nextStatus: InstitutionStatus =
      b.branch_status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const msg =
      nextStatus === "INACTIVE"
        ? `Deactivate branch "${b.branch_name}"? Historical records will be preserved.`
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

  // Filter activity logs related to this institution
  const relatedLogs = institution
    ? INITIAL_ACTIVITY_LOGS.filter(
        (l) =>
          l.record_id === institution.institution_code ||
          l.record_id === institution.id ||
          l.description.toLowerCase().includes(institution.institution_name.toLowerCase()) ||
          institution.branches.some((b) => l.record_id === b.branch_code)
      )
    : [];

  if (loading) {
    return (
      <div className="py-24">
        <LoadingState label="Loading institution profile..." />
      </div>
    );
  }

  if (error || !institution) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto py-12">
        <EmptyState
          icon={Building2}
          title="Institution Record Not Found"
          description={error || "The requested institution ID does not match any record."}
          actionLabel="Return to Institutions Directory"
          actionHref="/institutions"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Breadcrumb Header */}
      <PageHeader
        title={institution.institution_name}
        description={`Profile dossier for ${institution.institution_code} • ${institution.city}, ${institution.district}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Institutions", href: "/institutions" },
          { label: institution.institution_name },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/institutions">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>All Institutions</span>
              </Button>
            </Link>
            <Link href={`/institutions/${institution.id}/edit`}>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <Edit className="h-3.5 w-3.5 text-ink-secondary" />
                <span>Edit Profile</span>
              </Button>
            </Link>
            <Button
              size="sm"
              onClick={() => setAddBranchOpen(true)}
              className="gap-1.5 text-xs shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Branch</span>
            </Button>
          </div>
        }
      />

      {/* Notification Banner */}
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

      {/* HERO / IDENTITY CARD */}
      <Card className="border-border shadow-card bg-white">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 rounded-2xl bg-soft-green text-[#315B49] flex items-center justify-center shrink-0 shadow-xs">
                {institution.institution_type === "SCHOOL" ? (
                  <School className="h-7 w-7" />
                ) : (
                  <GraduationCap className="h-7 w-7" />
                )}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold text-ink-primary tracking-tight">
                    {institution.institution_name}
                  </h1>
                  <Badge variant="outline" className="font-mono text-xs font-semibold border-border text-primary bg-[#FAFBF9]">
                    {institution.institution_code}
                  </Badge>
                  {institution.institution_type === "SCHOOL" ? (
                    <Badge variant="secondary" className="bg-soft-blue text-[#2F5472] border-border text-xs gap-1 font-medium">
                      <School className="h-3 w-3" />
                      <span>School</span>
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-soft-peach text-[#7A4B3A] border-border text-xs gap-1 font-medium">
                      <GraduationCap className="h-3 w-3" />
                      <span>College</span>
                    </Badge>
                  )}
                  <StatusBadge status={institution.institution_status} />
                </div>
                <p className="text-xs text-ink-secondary flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                  <span>
                    {institution.address ? `${institution.address}, ` : ""}
                    {institution.city}, {institution.district}, {institution.state}{" "}
                    {institution.pincode ? `– ${institution.pincode}` : ""}
                  </span>
                </p>
              </div>
            </div>

            {/* Quick Status Control */}
            <div className="flex items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-border">
              <Button
                variant={institution.institution_status === "ACTIVE" ? "outline" : "default"}
                size="sm"
                onClick={handleToggleStatus}
                className="text-xs gap-1.5"
              >
                {institution.institution_status === "ACTIVE" ? (
                  <>
                    <XCircle className="h-3.5 w-3.5 text-error" />
                    <span>Deactivate</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                    <span>Activate</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SECTION A & B: OVERVIEW & LEADERSHIP GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* SECTION A: OVERVIEW */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section A: Institutional Overview
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-3.5 text-xs">
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Institution Code</span>
              <span className="col-span-2 font-mono font-semibold text-primary">
                {institution.institution_code}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Official Contact</span>
              <span className="col-span-2 font-mono font-medium text-ink-primary flex items-center gap-1.5">
                <Phone className="h-3 w-3 text-ink-muted" />
                <span>{institution.contact_number}</span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Email Address</span>
              <span className="col-span-2 text-ink-primary flex items-center gap-1.5">
                <Mail className="h-3 w-3 text-ink-muted" />
                <span>{institution.email || "Not specified"}</span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Campus Structure</span>
              <span className="col-span-2 text-ink-primary font-medium">
                {institution.has_multiple_branches
                  ? `Multi-Branch Network (${institution.branches.length} branches registered)`
                  : "Standalone Single Campus"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1">
              <span className="text-ink-muted font-medium">Registered Date</span>
              <span className="col-span-2 text-ink-secondary">
                {new Date(institution.created_at).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* SECTION B: MANAGEMENT CONTACTS */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section B: Leadership & Contacts
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-3.5 text-xs">
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Principal / Head</span>
              <span className="col-span-2 font-semibold text-ink-primary">
                {institution.principal_name || "Not specified"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Teacher Coordinator</span>
              <span className="col-span-2 font-medium text-ink-primary">
                {institution.teacher_coordinator_name || "Not assigned"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Coordinator Contact</span>
              <span className="col-span-2 font-mono text-ink-primary flex items-center gap-1.5">
                <Phone className="h-3 w-3 text-ink-muted" />
                <span>{institution.teacher_coordinator_contact || "Not provided"}</span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1">
              <span className="text-ink-muted font-medium">Verification Status</span>
              <span className="col-span-2 text-ink-primary flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                <span>Active Trust Participant</span>
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SECTION C: BRANCHES */}
      <Card id="branches" className="border-border shadow-card bg-white">
        <CardHeader className="pb-3 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-primary" />
              <div>
                <CardTitle className="text-sm font-semibold text-ink-primary">
                  Section C: Branch Network Locations
                </CardTitle>
                <CardDescription className="text-xs text-ink-secondary">
                  Sub-campuses and regional branch centers associated with {institution.institution_name}.
                </CardDescription>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAddBranchOpen(true)}
              className="gap-1.5 text-xs h-8"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add New Branch</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {institution.branches.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <GitBranch className="h-8 w-8 text-ink-muted mx-auto opacity-50" />
              <p className="text-xs font-medium text-ink-primary">No branches registered</p>
              <p className="text-[11px] text-ink-muted max-w-sm mx-auto">
                This institution is currently listed as a standalone single campus. Click "Add New Branch" if it operates multiple campuses.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="w-[120px] text-xs font-semibold text-ink-primary">
                    Branch ID
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Branch Name
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    City & Address
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Contact & Head
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-center">
                    Status
                  </TableHead>
                  <TableHead className="w-[80px] text-right text-xs font-semibold text-ink-primary">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {institution.branches.map((b) => (
                  <TableRow key={b.id} className="hover:bg-[#FAFBF9]">
                    <TableCell className="font-mono text-xs font-medium text-primary">
                      {b.branch_code}
                    </TableCell>
                    <TableCell>
                      <span className="font-semibold text-xs text-ink-primary block">
                        {b.branch_name}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-0.5 text-xs">
                        <span className="text-ink-primary font-medium block">{b.city}</span>
                        {b.branch_address && (
                          <span className="text-[11px] text-ink-muted block truncate max-w-[200px]">
                            {b.branch_address}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-0.5 text-xs">
                        {b.contact_number && (
                          <span className="font-mono text-ink-secondary block">
                            {b.contact_number}
                          </span>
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
                            onClick={() => handleOpenEditBranch(b)}
                            className="gap-2 cursor-pointer"
                          >
                            <Edit className="h-3.5 w-3.5 text-ink-secondary" />
                            <span>Edit Branch</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleToggleBranchStatus(b)}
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
        </CardContent>
      </Card>

      {/* SECTION D: STATISTICS PLACEHOLDERS (Strictly No Invented Numbers) */}
      <Card className="border-border shadow-card bg-white">
        <CardHeader className="pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            <div>
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section D: Institutional Participation Statistics
              </CardTitle>
              <CardDescription className="text-xs text-ink-secondary">
                Live metrics across students, teachers, and festival competition registrations.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-5 space-y-4">
          {/* Note Banner */}
          <div className="rounded-xl bg-[#F8FAF9] border border-border p-3.5 text-xs text-ink-secondary flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>Module Integration Notice:</strong> Student enrollment, teacher rosters, and competition registrations will populate automatically when <strong>Phase 4 (Students & Teachers)</strong> and <strong>Phase 5 (Registration Engine)</strong> are activated. In accordance with system specifications, no simulated or fabricated numbers are displayed.
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {[
              { label: "Total Students", icon: Users, status: "Awaiting Phase 4" },
              { label: "Total Teachers", icon: User, status: "Awaiting Phase 4" },
              { label: "Total Registrations", icon: Layers, status: "Awaiting Phase 5" },
              { label: "Competitions Entered", icon: Award, status: "Awaiting Phase 5" },
            ].map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-border bg-[#FCFDFC] space-y-2"
                >
                  <div className="flex items-center justify-between text-ink-muted">
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      {stat.label}
                    </span>
                    <Icon className="h-3.5 w-3.5 opacity-60" />
                  </div>
                  <div className="text-lg font-bold text-ink-muted font-mono">—</div>
                  <Badge variant="outline" className="text-[10px] text-ink-muted border-border font-normal bg-white">
                    {stat.status}
                  </Badge>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* SECTION E: ACTIVITY HISTORY */}
      <Card className="border-border shadow-card bg-white">
        <CardHeader className="pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <div>
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section E: Audit & Activity History
              </CardTitle>
              <CardDescription className="text-xs text-ink-secondary">
                Immutable administrative actions recorded for this institution and its branches.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {relatedLogs.length === 0 ? (
            <div className="p-6 text-center text-xs text-ink-muted">
              No recent audit activity recorded for this institution.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="w-[140px] text-xs font-semibold text-ink-primary">
                    Timestamp
                  </TableHead>
                  <TableHead className="w-[160px] text-xs font-semibold text-ink-primary">
                    Actor
                  </TableHead>
                  <TableHead className="w-[130px] text-xs font-semibold text-ink-primary">
                    Action
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Description
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {relatedLogs.map((log) => (
                  <TableRow key={log.id} className="text-xs">
                    <TableCell className="text-ink-secondary flex items-center gap-1.5 font-mono text-[11px]">
                      <Clock className="h-3 w-3 text-ink-muted" />
                      <span>{new Date(log.created_at).toLocaleString("en-IN")}</span>
                    </TableCell>
                    <TableCell className="font-medium text-ink-primary">
                      {log.user_name}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-[11px] bg-soft-green text-[#315B49] border-border">
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-ink-secondary">
                      {log.description}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* MODAL: ADD BRANCH */}
      <Dialog open={addBranchOpen} onOpenChange={setAddBranchOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-primary" />
              <span>Add New Branch</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Add a branch campus under <strong>{institution.institution_name}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBranch} className="space-y-3.5 py-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink-primary">
                Branch Name *
              </label>
              <Input
                required
                placeholder="e.g. Gajuwaka Campus, MVP Branch"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">City</label>
                <Input
                  value={branchCity}
                  onChange={(e) => setBranchCity(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">District</label>
                <Input
                  value={branchDistrict}
                  onChange={(e) => setBranchDistrict(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-ink-secondary">
                Branch Address / Street
              </label>
              <Input
                placeholder="Street address or landmark"
                value={branchAddress}
                onChange={(e) => setBranchAddress(e.target.value)}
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
                  value={branchContact}
                  onChange={(e) => setBranchContact(e.target.value)}
                  className="text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">
                  Branch Head / In-charge
                </label>
                <Input
                  placeholder="e.g. V. Narasimha Murthy"
                  value={branchHead}
                  onChange={(e) => setBranchHead(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddBranchOpen(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={branchSubmitting}
                className="text-xs"
              >
                {branchSubmitting ? "Adding..." : "Save Branch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: EDIT BRANCH */}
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
                  Branch Name *
                </label>
                <Input
                  required
                  value={editBranchName}
                  onChange={(e) => setEditBranchName(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink-secondary">City</label>
                  <Input
                    value={editBranchCity}
                    onChange={(e) => setEditBranchCity(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink-secondary">District</label>
                  <Input
                    value={editBranchDistrict}
                    onChange={(e) => setEditBranchDistrict(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">
                  Address
                </label>
                <Input
                  value={editBranchAddress}
                  onChange={(e) => setEditBranchAddress(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink-secondary">
                    Contact Number
                  </label>
                  <Input
                    value={editBranchContact}
                    onChange={(e) => setEditBranchContact(e.target.value)}
                    className="text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink-secondary">
                    Branch Head
                  </label>
                  <Input
                    value={editBranchHead}
                    onChange={(e) => setEditBranchHead(e.target.value)}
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
                  disabled={editBranchSubmitting}
                  className="text-xs"
                >
                  {editBranchSubmitting ? "Updating..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
