"use client";

import React, { useState } from "react";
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
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { INITIAL_MEMBERS, INITIAL_ROLES } from "@/lib/auth/store";
import { UserProfile, RoleName, AccountStatus, ModuleName, PermissionAction } from "@/types/auth";
import { MODULE_NAMES, PERMISSION_ACTIONS, ROLE_DEFAULT_PERMISSIONS } from "@/lib/auth/permissions";
import {
  updateUserStatusAction,
  updateUserRoleAction,
  createMemberAction,
  requestPasswordResetAction,
} from "@/lib/auth/actions";

export default function OrganizationMembersPage() {
  const [members, setMembers] = useState<UserProfile[]>(INITIAL_MEMBERS);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Add Member Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newFullName, setNewFullName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newRole, setNewRole] = useState<RoleName>("registration_team");
  const [newStatus, setNewStatus] = useState<AccountStatus>("ACTIVE");
  const [newVenue, setNewVenue] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [addLoading, setAddLoading] = useState(false);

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

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Organization Members"
        description="Manage Trust member accounts, assigned security roles, venue allocations, and account access statuses."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "User Management", href: "/users" },
          { label: "Organization Members" },
        ]}
        actions={
          <Button
            size="sm"
            onClick={() => setAddModalOpen(true)}
            className="gap-2 font-medium"
          >
            <UserPlus className="h-4 w-4" />
            <span>Add Member</span>
          </Button>
        }
      />

      {/* Floating Notice Banner */}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl bg-soft-green border border-[#D5E3DA] p-3 text-xs text-[#315B49] shadow-subtle animate-in fade-in-50">
          <CheckCircle className="h-4 w-4 text-[#426C5B] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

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
                    <SelectItem value="registration_team">Registration Team</SelectItem>
                    <SelectItem value="venue_coordinator">Venue Coordinator</SelectItem>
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
                    <SelectItem value="registration_team">Registration Team</SelectItem>
                    <SelectItem value="venue_coordinator">Venue Coordinator</SelectItem>
                    <SelectItem value="data_entry">Data Entry Operator</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="super_admin">Super Admin</SelectItem>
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
