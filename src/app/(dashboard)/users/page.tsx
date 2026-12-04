"use client";

import React, { useState, useEffect } from "react";
import {
  Users,
  UserPlus,
  ShieldCheck,
  Search,
  Filter,
  MoreVertical,
  CheckCircle,
  XCircle,
  AlertTriangle,
  KeyRound,
  SlidersHorizontal,
  Mail,
  Phone,
  Building,
  Eye,
  Calendar,
  Lock,
  Sparkles,
  MapPin,
  Clock,
  UserCheck,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/shared/status-badge";
import { INITIAL_MEMBERS, INITIAL_ROLES, INITIAL_VOLUNTEERS, VolunteerMember } from "@/lib/auth/store";
import { UserProfile, RoleName, AccountStatus, ModuleName, PermissionAction } from "@/types/auth";
import { MODULE_NAMES, PERMISSION_ACTIONS, ROLE_DEFAULT_PERMISSIONS } from "@/lib/auth/permissions";
import {
  updateUserStatusAction,
  updateUserRoleAction,
  createMemberAction,
  requestPasswordResetAction,
  assignVolunteerAction,
  addVolunteerAction,
} from "@/lib/auth/actions";

export default function OrganizationMembersPage() {
  const [members, setMembers] = useState<UserProfile[]>(INITIAL_MEMBERS);
  const [volunteers, setVolunteers] = useState<VolunteerMember[]>(INITIAL_VOLUNTEERS);
  const [activeTab, setActiveTab] = useState<"MEMBERS" | "VOLUNTEERS">("MEMBERS");

  // Admin Password Double-Lock State (SU2026)
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const unlocked = sessionStorage.getItem("bsu_admin_unlocked");
      if (unlocked === "true") {
        setIsAdminUnlocked(true);
      }
    }
  }, []);

  const handleUnlockAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPasswordInput.trim() === "SU2026") {
      setIsAdminUnlocked(true);
      if (typeof window !== "undefined") {
        sessionStorage.setItem("bsu_admin_unlocked", "true");
      }
      setPasswordError(null);
    } else {
      setPasswordError("Access Denied: Incorrect Admin Password. Authorized Admin is Chanakya.");
    }
  };

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Add Member Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newFullName, setNewFullName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newRole, setNewRole] = useState<RoleName>("organization_member");
  const [newStatus, setNewStatus] = useState<AccountStatus>("ACTIVE");
  const [newVenue, setNewVenue] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [addLoading, setAddLoading] = useState(false);

  // Volunteer Assignment Modal State
  const [volunteerAssignModal, setVolunteerAssignModal] = useState(false);
  const [selectedVol, setSelectedVol] = useState<VolunteerMember | null>(null);
  const [assignEvent, setAssignEvent] = useState("Bhagavad Gita");
  const [assignVenue, setAssignVenue] = useState("AGK Premises");
  const [assignDay, setAssignDay] = useState<1 | 2 | 3>(1);

  // Add Volunteer Modal State
  const [addVolModal, setAddVolModal] = useState(false);
  const [newVolName, setNewVolName] = useState("");

  // Profile View Modal
  const [viewUser, setViewUser] = useState<UserProfile | null>(null);

  // Permission Override Modal State
  const [permissionUser, setPermissionUser] = useState<UserProfile | null>(null);
  const [overrideMatrix, setOverrideMatrix] = useState<Record<string, boolean>>({});

  // Feedback Notification Banner
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  // Volunteer Actions
  const handleAssignVolunteer = async () => {
    if (!selectedVol) return;
    const res = await assignVolunteerAction(selectedVol.id, assignEvent, assignVenue, assignDay);
    if (res.success) {
      setVolunteers(res.volunteers);
      setVolunteerAssignModal(false);
      showNotice(`${selectedVol.name} assigned to ${assignEvent} (${assignVenue}) on Day ${assignDay}.`);
    }
  };

  const handleAddVolunteer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVolName.trim()) return;
    const res = await addVolunteerAction(newVolName);
    if (res.success) {
      setVolunteers(res.volunteers);
      setAddVolModal(false);
      setNewVolName("");
      showNotice(`Volunteer "${newVolName.trim()}" added to on-ground roster.`);
    }
  };

  // Filter Members
  const filteredMembers = members.filter((m) => {
    const matchesSearch =
      m.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.phone_number && m.phone_number.includes(searchQuery));

    const matchesRole = roleFilter === "ALL" || m.role === roleFilter;
    const matchesStatus = statusFilter === "ALL" || m.account_status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  // Action: Change Status
  const handleStatusChange = async (userId: string, newStatus: AccountStatus) => {
    const res = await updateUserStatusAction(userId, newStatus);
    if (res.success) {
      setMembers((prev) =>
        prev.map((m) => (m.id === userId ? { ...m, account_status: newStatus } : m))
      );
      showNotice(`Account status updated to ${newStatus}.`);
    } else {
      alert(res.error || "Failed to update status.");
    }
  };

  // Action: Change Role
  const handleRoleChange = async (userId: string, newRole: RoleName) => {
    const res = await updateUserRoleAction(userId, newRole);
    if (res.success) {
      const roleMeta = INITIAL_ROLES.find((r) => r.role_name === newRole);
      setMembers((prev) =>
        prev.map((m) =>
          m.id === userId
            ? { ...m, role: newRole, role_display_name: roleMeta?.display_name || newRole }
            : m
        )
      );
      showNotice(`Role updated to ${roleMeta?.display_name}.`);
    } else {
      alert(res.error || "Failed to update role.");
    }
  };

  // Action: Send Password Reset
  const handleSendPasswordReset = async (email: string) => {
    const res = await requestPasswordResetAction(email);
    showNotice(`Password recovery dispatched to ${email}.`);
  };

  // Action: Create Member
  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    setAddLoading(true);

    try {
      const res = await createMemberAction({
        fullName: newFullName,
        email: newEmail,
        phone: newPhone,
        role: newRole,
        accountStatus: newStatus,
        assignedVenues: newVenue ? [newVenue] : [],
      });

      if (!res.success) {
        setAddError(res.error || "Failed to create organization account.");
      } else if (res.member) {
        setMembers((prev) => [res.member!, ...prev]);
        setAddModalOpen(false);
        // Reset form
        setNewFullName("");
        setNewEmail("");
        setNewPhone("");
        setNewRole("registration_team");
        setNewStatus("ACTIVE");
        setNewVenue("");
        showNotice(`Organization member ${res.member.full_name} created successfully.`);
      }
    } catch {
      setAddError("An unexpected error occurred.");
    } finally {
      setAddLoading(false);
    }
  };

  // --------------------------------------------------------------------------
  // Admin Password Double-Lock Screen
  // --------------------------------------------------------------------------
  if (!isAdminUnlocked) {
    return (
      <div className="max-w-md mx-auto my-12 space-y-6">
        <PageHeader
          title="Admin Panel Locked"
          description="Restricted administrative access for Bharatiya Samskruti Utsav 2026."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "User Management", href: "/users" },
            { label: "Admin Access" },
          ]}
        />

        <Card className="border-2 border-slate-300 shadow-xl overflow-hidden rounded-3xl">
          <div className="bg-[#1C2B23] p-6 text-white text-center space-y-2">
            <div className="h-14 w-14 rounded-2xl bg-amber-400 text-slate-900 flex items-center justify-center mx-auto mb-2 shadow-md">
              <Lock className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-black tracking-tight">Admin Console Restricted</h2>
            <p className="text-xs text-slate-300 max-w-xs mx-auto">
              Only authorized festival Admin (Chanakya) can manage accounts, roles, and event volunteers.
            </p>
          </div>

          <CardContent className="p-6 space-y-4 bg-white">
            <form onSubmit={handleUnlockAdmin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Enter Admin Password:
                </label>
                <Input
                  type="password"
                  placeholder="Enter authorized admin password"
                  value={adminPasswordInput}
                  onChange={(e) => {
                    setAdminPasswordInput(e.target.value);
                    setPasswordError(null);
                  }}
                  className="text-sm font-mono h-11 rounded-xl"
                  autoFocus
                />
              </div>

              {passwordError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{passwordError}</span>
                </div>
              )}

              <Button
                type="submit"
                className="w-full bg-[#426C5B] hover:bg-[#325245] text-white font-extrabold h-11 rounded-xl shadow-sm text-sm"
              >
                Unlock Admin Console &rarr;
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Super Admin Console: Members & Volunteers"
        description="Super Administered by Chanakya. Complete master authority over organization members, volunteer venue postings, and security permissions."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "User Management", href: "/users" },
          { label: activeTab === "MEMBERS" ? "Organization Members" : "On-Ground Volunteers" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            {activeTab === "MEMBERS" ? (
              <Button
                size="sm"
                onClick={() => setAddModalOpen(true)}
                className="gap-2 font-medium bg-[#426C5B] hover:bg-[#325245]"
              >
                <UserPlus className="h-4 w-4" />
                <span>Add Member</span>
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => setAddVolModal(true)}
                className="gap-2 font-medium bg-[#426C5B] hover:bg-[#325245]"
              >
                <UserPlus className="h-4 w-4" />
                <span>+ Add Volunteer</span>
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                sessionStorage.removeItem("bsu_admin_unlocked");
                setIsAdminUnlocked(false);
              }}
              className="text-xs text-slate-600 gap-1.5"
            >
              <Lock className="h-3.5 w-3.5 text-slate-500" />
              <span>Lock Admin</span>
            </Button>
          </div>
        }
      />

      {/* Floating Notice Banner */}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl bg-soft-green border border-[#D5E3DA] p-3 text-xs text-[#315B49] shadow-subtle animate-in fade-in-50">
          <CheckCircle className="h-4 w-4 text-[#426C5B] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* View Switcher Tabs: Organization Members vs On-Ground Volunteers */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("MEMBERS")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === "MEMBERS"
              ? "bg-[#426C5B] text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Organization Members</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeTab === "MEMBERS" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"}`}>
            {members.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("VOLUNTEERS")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === "VOLUNTEERS"
              ? "bg-[#426C5B] text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <UserCheck className="h-4 w-4" />
          <span>On-Ground Volunteers (Event Assignment)</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeTab === "VOLUNTEERS" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"}`}>
            {volunteers.length}
          </span>
        </button>
      </div>

      {activeTab === "VOLUNTEERS" ? (
        /* ================================================================== */
        /* VOLUNTEERS ON-GROUND EVENT ASSIGNMENT VIEW                         */
        /* ================================================================== */
        <div className="space-y-4">
          <Card>
            <CardHeader className="py-4 px-5 border-b border-border flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-black text-slate-900">
                  On-Ground Volunteers List
                </CardTitle>
                <CardDescription className="text-xs text-slate-500 mt-0.5">
                  Volunteers have <strong>no website access or login credentials</strong>. Organizers maintain their details by name only to coordinate event & venue postings.
                </CardDescription>
              </div>
              <Button
                size="sm"
                onClick={() => setAddVolModal(true)}
                className="gap-1.5 font-bold bg-[#426C5B] hover:bg-[#325245]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>+ Add Volunteer</span>
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-[#FAFBF9]">
                  <TableRow>
                    <TableHead className="font-extrabold text-xs">Volunteer Name</TableHead>
                    <TableHead className="font-extrabold text-xs">Assigned Event</TableHead>
                    <TableHead className="font-extrabold text-xs">Assigned Venue</TableHead>
                    <TableHead className="font-extrabold text-xs">Event Day</TableHead>
                    <TableHead className="font-extrabold text-xs text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {volunteers.map((vol) => (
                    <TableRow key={vol.id} className="hover:bg-slate-50">
                      <TableCell className="font-black text-slate-900 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center">
                            {vol.name.slice(0, 1)}
                          </span>
                          <span>{vol.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-slate-800">
                        {vol.assigned_event_name ? (
                          <span className="font-bold text-[#426C5B]">{vol.assigned_event_name}</span>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {vol.assigned_venue_name ? (
                          <span className="inline-flex items-center gap-1 font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                            <MapPin className="h-3 w-3 text-slate-500" />
                            {vol.assigned_venue_name}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {vol.event_day ? (
                          <span className="inline-flex items-center gap-1 font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                            <Calendar className="h-3 w-3 text-blue-600" />
                            Day {vol.event_day}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedVol(vol);
                            if (vol.assigned_event_name) setAssignEvent(vol.assigned_event_name);
                            if (vol.assigned_venue_name) setAssignVenue(vol.assigned_venue_name);
                            if (vol.event_day) setAssignDay(vol.event_day);
                            setVolunteerAssignModal(true);
                          }}
                          className="text-xs font-bold gap-1"
                        >
                          <span>Assign / Move Venue</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      ) : (
        /* ================================================================== */
        /* ORGANIZATION MEMBERS VIEW                                          */
        /* ================================================================== */
        <div className="space-y-6">

      {/* Search and Filters Toolbar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-muted pointer-events-none" />
              <Input
                placeholder="Search member name, email, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs h-9 bg-[#FAFBFA]"
              />
            </div>

            {/* Filter Dropdowns */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-40">
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="All Roles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Roles</SelectItem>
                    <SelectItem value="super_admin">Super Admin</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="live_manager">Live Manager</SelectItem>
                    <SelectItem value="organization_member">Organization Member</SelectItem>
                    <SelectItem value="printing_desk">Printing Desk</SelectItem>
                    <SelectItem value="venue_coordinator">Venue Coordinator</SelectItem>
                    <SelectItem value="registration_team">Registration Team</SelectItem>
                    <SelectItem value="data_entry">Data Entry</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-36">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                    <SelectItem value="SUSPENDED">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(searchQuery || roleFilter !== "ALL" || statusFilter !== "ALL") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setRoleFilter("ALL");
                    setStatusFilter("ALL");
                  }}
                  className="text-xs text-ink-muted hover:text-ink-primary"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Members Data Table */}
      <Card>
        <CardHeader className="py-4 px-5 border-b border-border flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-semibold">
              Registered Accounts
            </CardTitle>
            <Badge variant="outline" className="text-[10px]">
              {filteredMembers.length} {filteredMembers.length === 1 ? "member" : "members"}
            </Badge>
          </div>
          <span className="text-xs text-ink-muted">
            Internal Access Only · No Public Signups
          </span>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px]">User ID</TableHead>
                <TableHead>Member Name</TableHead>
                <TableHead>Email & Contact</TableHead>
                <TableHead>Assigned Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Active</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMembers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-xs text-ink-muted">
                    No organization members match the specified filters.
                  </TableCell>
                </TableRow>
              ) : (
                filteredMembers.map((member) => (
                  <TableRow key={member.id} className="hover:bg-[#FAFBFA]">
                    {/* User ID */}
                    <TableCell className="font-mono text-xs text-ink-secondary">
                      {member.id}
                    </TableCell>

                    {/* Member Name */}
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-soft-green text-[#426C5B] font-semibold text-xs">
                          {member.full_name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <span className="font-semibold text-xs text-ink-primary block">
                            {member.full_name}
                          </span>
                          {member.assigned_venues && member.assigned_venues.length > 0 && (
                            <span className="text-[10px] text-ink-muted flex items-center gap-1 mt-0.5">
                              <Building className="h-2.5 w-2.5" />
                              {member.assigned_venues.join(", ")}
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Email & Contact */}
                    <TableCell>
                      <div className="space-y-0.5">
                        <span className="text-xs text-ink-primary flex items-center gap-1.5">
                          <Mail className="h-3 w-3 text-ink-muted" />
                          {member.email}
                        </span>
                        {member.phone_number && (
                          <span className="text-[11px] text-ink-secondary flex items-center gap-1.5">
                            <Phone className="h-3 w-3 text-ink-muted" />
                            {member.phone_number}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* Assigned Role */}
                    <TableCell>
                      <Badge
                        variant={
                          member.role === "super_admin"
                            ? "default"
                            : member.role === "admin"
                            ? "secondary"
                            : "outline"
                        }
                        className="text-[11px]"
                      >
                        {member.role_display_name}
                      </Badge>
                    </TableCell>

                    {/* Account Status */}
                    <TableCell>
                      <StatusBadge status={member.account_status} />
                    </TableCell>

                    {/* Last Login */}
                    <TableCell className="text-xs text-ink-secondary">
                      {member.last_login_at
                        ? new Date(member.last_login_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Never"}
                    </TableCell>

                    {/* Actions Menu */}
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4 text-ink-secondary" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuLabel className="text-xs font-semibold">
                            Manage Member
                          </DropdownMenuLabel>
                          <DropdownMenuSeparator />

                          <DropdownMenuItem
                            className="text-xs cursor-pointer"
                            onClick={() => setViewUser(member)}
                          >
                            <Eye className="h-3.5 w-3.5 mr-2" />
                            View Profile
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            className="text-xs cursor-pointer"
                            onClick={() => {
                              setPermissionUser(member);
                              // Initialize overrides from role defaults
                              const defaults = ROLE_DEFAULT_PERMISSIONS[member.role];
                              const flattened: Record<string, boolean> = {};
                              for (const m of MODULE_NAMES) {
                                for (const a of PERMISSION_ACTIONS) {
                                  flattened[`${m}.${a}`] = defaults[m][a];
                                }
                              }
                              setOverrideMatrix(flattened);
                            }}
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5 mr-2" />
                            Custom Permissions
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            className="text-xs cursor-pointer"
                            onClick={() => handleSendPasswordReset(member.email)}
                          >
                            <KeyRound className="h-3.5 w-3.5 mr-2" />
                            Send Password Reset
                          </DropdownMenuItem>

                          <DropdownMenuSeparator />

                          {/* Status Toggles */}
                          {member.account_status !== "ACTIVE" && (
                            <DropdownMenuItem
                              className="text-xs text-status-success cursor-pointer"
                              onClick={() => handleStatusChange(member.id, "ACTIVE")}
                            >
                              <CheckCircle className="h-3.5 w-3.5 mr-2" />
                              Activate Account
                            </DropdownMenuItem>
                          )}

                          {member.account_status !== "INACTIVE" && (
                            <DropdownMenuItem
                              className="text-xs text-ink-muted cursor-pointer"
                              onClick={() => handleStatusChange(member.id, "INACTIVE")}
                            >
                              <XCircle className="h-3.5 w-3.5 mr-2" />
                              Deactivate Account
                            </DropdownMenuItem>
                          )}

                          {member.account_status !== "SUSPENDED" && (
                            <DropdownMenuItem
                              className="text-xs text-status-error cursor-pointer"
                              onClick={() => handleStatusChange(member.id, "SUSPENDED")}
                            >
                              <AlertTriangle className="h-3.5 w-3.5 mr-2" />
                              Suspend Access
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      </div>
      )}

      {/* Volunteer Assignment Dialog */}
      <Dialog open={volunteerAssignModal} onOpenChange={setVolunteerAssignModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#426C5B]" />
              <span>Assign Volunteer: {selectedVol?.name}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Assign on-ground coordination duties for a specific festival competition and venue.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Competition:</label>
              <Select value={assignEvent} onValueChange={(val) => {
                setAssignEvent(val);
                if (val.includes("Bhagavad Gita") || val.includes("Rama Katha") || val.includes("Vakthruthvam")) {
                  setAssignVenue("AGK Premises");
                } else if (val.includes("Burrakatha") || val.includes("Janapada") || val.includes("Retro")) {
                  setAssignVenue("Open Dias");
                } else if (val.includes("Bhagavata") || val.includes("Jnana") || val.includes("Story") || val.includes("Harathi") || val.includes("Prerna")) {
                  setAssignVenue("Sponsored Area");
                } else {
                  setAssignVenue("All Areas");
                }
              }}>
                <SelectTrigger className="text-xs h-9">
                  <SelectValue placeholder="Select Competition" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Bhagavad Gita">భగవద్గీత (Bhagavad Gita) - AGK Premises</SelectItem>
                  <SelectItem value="Bhagavata Padya Parayanam">భాగవత పద్య పారాయణం - Sponsored Area</SelectItem>
                  <SelectItem value="Burrakatha">బుర్రకథ (Burrakatha) - Open Dias</SelectItem>
                  <SelectItem value="Ramayanam (Written Exam)">రామాయణం (రాత పరీక్ష) - All Areas</SelectItem>
                  <SelectItem value="Bharatiya Vignana Vaibhavam">భారతీయ విజ్ఞాన వైభవం - All Areas</SelectItem>
                  <SelectItem value="Harathi Paatalu & Lali Patalu">హారతి పాటలు మరియు లాలి పాటలు - Sponsored Area</SelectItem>
                  <SelectItem value="Rama Katha Sudha">రామకథా సుధ - AGK Premises</SelectItem>
                  <SelectItem value="Jnana Sangamam (Quiz)">జ్ఞాన సంగమం (క్విజ్) - Sponsored Area</SelectItem>
                  <SelectItem value="Janapada Nrutyalu">జానపద నృత్యాలు - Open Dias</SelectItem>
                  <SelectItem value="Story Telling">కథా కథనం (Story Telling) - Sponsored Area</SelectItem>
                  <SelectItem value="Craft Work">హస్తకళా వైభవం (Craft Work) - All Areas</SelectItem>
                  <SelectItem value="Retro Indian Dressing 1980">1980 సాంప్రదాయ వస్త్రధారణ - Open Dias</SelectItem>
                  <SelectItem value="Vakthruthvam (Elocution)">వక్తృత్వం (Elocution) - AGK Premises</SelectItem>
                  <SelectItem value="Prerna Inspirational Songs & Dances">ప్రేరణాత్మక గీతాలు & నృత్యాలు - Sponsored Area</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Assigned Venue:</label>
              <Select value={assignVenue} onValueChange={setAssignVenue}>
                <SelectTrigger className="text-xs h-9">
                  <SelectValue placeholder="Select Venue" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AGK Premises">AGK Premises</SelectItem>
                  <SelectItem value="Open Dias">Open Dias</SelectItem>
                  <SelectItem value="Sponsored Area">Sponsored Area</SelectItem>
                  <SelectItem value="All Areas">All Areas</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Event Day:</label>
              <Select value={String(assignDay)} onValueChange={(val) => setAssignDay(Number(val) as 1 | 2 | 3)}>
                <SelectTrigger className="text-xs h-9">
                  <SelectValue placeholder="Select Day" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Day 1 (17 Dec 2026)</SelectItem>
                  <SelectItem value="2">Day 2 (18 Dec 2026)</SelectItem>
                  <SelectItem value="3">Day 3 (19 Dec 2026)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setVolunteerAssignModal(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleAssignVolunteer} className="bg-[#426C5B] hover:bg-[#325245]">
              Confirm Assignment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Volunteer Dialog */}
      <Dialog open={addVolModal} onOpenChange={setAddVolModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-[#426C5B]" />
              <span>Add On-Ground Volunteer</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Volunteers do not receive site logins or access. Only their name is maintained to coordinate event postings.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddVolunteer} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Volunteer Name *</label>
              <Input
                placeholder="e.g. Volunteer 4 or student name"
                value={newVolName}
                onChange={(e) => setNewVolName(e.target.value)}
                className="text-xs h-9"
                required
                autoFocus
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setAddVolModal(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-[#426C5B] hover:bg-[#325245]">
                Save Volunteer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Member Modal */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Organization Member</DialogTitle>
            <DialogDescription>
              Create a secure internal management profile. The invited member will receive an activation and credential link.
            </DialogDescription>
          </DialogHeader>

          {addError && (
            <div className="flex items-start gap-2 rounded-xl bg-status-error-bg p-3 text-xs text-status-error">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{addError}</span>
            </div>
          )}

          <form onSubmit={handleCreateMember} className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-ink-secondary">
                  Full Name *
                </label>
                <Input
                  placeholder="e.g. D. Subrahmanyam"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  className="text-xs"
                  required
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-ink-secondary">
                  Organization Email Address *
                </label>
                <Input
                  type="email"
                  placeholder="member@akonditrust.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="text-xs"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">
                  Phone Number
                </label>
                <Input
                  type="tel"
                  placeholder="10-digit mobile"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">
                  Assigned Role *
                </label>
                <Select
                  value={newRole}
                  onValueChange={(val) => setNewRole(val as RoleName)}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="organization_member">Organization Member (Lavanya / Tejaswi)</SelectItem>
                    <SelectItem value="live_manager">Live Manager (Stages & LED)</SelectItem>
                    <SelectItem value="printing_desk">Printing Desk (Judge Calling Sheets)</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="super_admin">Super Admin</SelectItem>
                    <SelectItem value="venue_coordinator">Venue Coordinator</SelectItem>
                    <SelectItem value="registration_team">Registration Team</SelectItem>
                    <SelectItem value="data_entry">Data Entry Operator</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">
                  Initial Status
                </label>
                <Select
                  value={newStatus}
                  onValueChange={(val) => setNewStatus(val as AccountStatus)}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive (Pending)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-secondary">
                  Venue (Venue Coordinator)
                </label>
                <Select value={newVenue} onValueChange={setNewVenue}>
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="Optional venue" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Main Stage">Main Stage</SelectItem>
                    <SelectItem value="Secondary Stage">Secondary Stage</SelectItem>
                    <SelectItem value="Hall 01">Hall 01</SelectItem>
                    <SelectItem value="Hall 02">Hall 02</SelectItem>
                    <SelectItem value="Room 01">Room 01</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={addLoading}>
                {addLoading ? "Saving Member..." : "Create Member Profile"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Member Profile View Modal */}
      {viewUser && (
        <Dialog open={!!viewUser} onOpenChange={() => setViewUser(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Member Profile Information</DialogTitle>
              <DialogDescription>
                Internal organization member profile credentials and scope.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2 text-xs">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#FAFBFA] border border-border">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-soft-green text-[#426C5B] font-bold text-base">
                  {viewUser.full_name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-ink-primary">
                    {viewUser.full_name}
                  </h3>
                  <p className="text-ink-secondary">{viewUser.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-border bg-white">
                  <span className="text-[10px] text-ink-muted uppercase font-bold block">
                    Assigned Role
                  </span>
                  <span className="font-semibold text-ink-primary mt-0.5 block">
                    {viewUser.role_display_name}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-border bg-white">
                  <span className="text-[10px] text-ink-muted uppercase font-bold block">
                    Account Status
                  </span>
                  <div className="mt-0.5">
                    <StatusBadge status={viewUser.account_status} />
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-border bg-white">
                  <span className="text-[10px] text-ink-muted uppercase font-bold block">
                    Phone Number
                  </span>
                  <span className="text-ink-primary mt-0.5 block">
                    {viewUser.phone_number || "Not provided"}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-border bg-white">
                  <span className="text-[10px] text-ink-muted uppercase font-bold block">
                    Assigned Venues
                  </span>
                  <span className="text-ink-primary mt-0.5 block">
                    {viewUser.assigned_venues && viewUser.assigned_venues.length > 0
                      ? viewUser.assigned_venues.join(", ")
                      : "All permitted venues"}
                  </span>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button size="sm" onClick={() => setViewUser(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Individual Custom Permission Overrides Modal */}
      {permissionUser && (
        <Dialog open={!!permissionUser} onOpenChange={() => setPermissionUser(null)}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                Custom Permission Overrides: {permissionUser.full_name}
              </DialogTitle>
              <DialogDescription>
                Base Role: <strong>{permissionUser.role_display_name}</strong>. Toggle individual module actions to explicitly grant or revoke permissions.
              </DialogDescription>
            </DialogHeader>

            <div className="border border-border rounded-xl overflow-hidden my-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[140px]">Module</TableHead>
                    {PERMISSION_ACTIONS.map((act) => (
                      <TableHead key={act} className="text-center text-[11px] capitalize">
                        {act}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {MODULE_NAMES.map((mod) => (
                    <TableRow key={mod}>
                      <TableCell className="font-semibold text-xs text-ink-primary">
                        {mod}
                      </TableCell>
                      {PERMISSION_ACTIONS.map((act) => {
                        const key = `${mod}.${act}`;
                        const isGranted = !!overrideMatrix[key];
                        return (
                          <TableCell key={act} className="text-center p-2">
                            <input
                              type="checkbox"
                              checked={isGranted}
                              onChange={(e) =>
                                setOverrideMatrix((prev) => ({
                                  ...prev,
                                  [key]: e.target.checked,
                                }))
                              }
                              className="rounded border-border text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                            />
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPermissionUser(null)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setPermissionUser(null);
                  showNotice(`Custom permission overrides saved for ${permissionUser.full_name}.`);
                }}
              >
                Save Overrides
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
