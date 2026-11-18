"use client";

import React, { useState } from "react";
import {
  Shield,
  ShieldCheck,
  Check,
  X,
  Save,
  RotateCcw,
  Info,
  Lock,
  Layers,
  CheckCircle2,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { INITIAL_ROLES, INITIAL_MEMBERS } from "@/lib/auth/store";
import {
  MODULE_NAMES,
  PERMISSION_ACTIONS,
  ROLE_DEFAULT_PERMISSIONS,
} from "@/lib/auth/permissions";
import { RoleName, PermissionMatrix, ModuleName, PermissionAction } from "@/types/auth";

export default function RolesAndPermissionsPage() {
  const [selectedRole, setSelectedRole] = useState<RoleName>("admin");
  const [matrices, setMatrices] = useState<Record<RoleName, PermissionMatrix>>(
    JSON.parse(JSON.stringify(ROLE_DEFAULT_PERMISSIONS))
  );
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const activeMatrix = matrices[selectedRole];
  const activeRoleMeta = INITIAL_ROLES.find((r) => r.role_name === selectedRole);

  const isSuperAdmin = selectedRole === "super_admin";

  const togglePermission = (mod: ModuleName, act: PermissionAction) => {
    if (isSuperAdmin) return; // Super admin permissions cannot be revoked

    setMatrices((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy[selectedRole][mod][act] = !copy[selectedRole][mod][act];
      return copy;
    });
  };

  const handleResetToDefaults = () => {
    setMatrices((prev) => ({
      ...prev,
      [selectedRole]: JSON.parse(
        JSON.stringify(ROLE_DEFAULT_PERMISSIONS[selectedRole])
      ),
    }));
    setSaveNotice(`Permissions reset to standard template for ${activeRoleMeta?.display_name}.`);
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const handleSaveMatrix = () => {
    setSaveNotice(`Permission matrix successfully saved and enforced for ${activeRoleMeta?.display_name}.`);
    setTimeout(() => setSaveNotice(null), 3500);
  };

  // Count assigned members for each role dynamically
  const getMemberCount = (roleName: RoleName) => {
    return INITIAL_MEMBERS.filter((m) => m.role === roleName).length;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles & Permissions Matrix"
        description="Configure granular module action capabilities across the 6 organizational roles. Role templates define baseline permissions, with individual member overrides supported."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "User Management", href: "/users" },
          { label: "Roles & Permissions" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetToDefaults}
              disabled={isSuperAdmin}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Defaults</span>
            </Button>
            <Button
              size="sm"
              onClick={handleSaveMatrix}
              disabled={isSuperAdmin}
              className="gap-1.5"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Changes</span>
            </Button>
          </div>
        }
      />

      {/* Save Notification */}
      {saveNotice && (
        <div className="flex items-center gap-2 rounded-xl bg-soft-green border border-[#D5E3DA] p-3 text-xs text-[#315B49] shadow-subtle animate-in fade-in-50">
          <CheckCircle2 className="h-4 w-4 text-[#426C5B] shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}

      {/* Role Selection Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {INITIAL_ROLES.map((role) => {
          const isSelected = selectedRole === role.role_name;
          const count = getMemberCount(role.role_name);

          return (
            <button
              key={role.id}
              onClick={() => setSelectedRole(role.role_name)}
              className={`p-3.5 rounded-xl border text-left transition-all relative ${
                isSelected
                  ? "bg-white border-primary ring-2 ring-primary/20 shadow-subtle"
                  : "bg-[#FAFBFA] border-border hover:bg-white hover:border-border/80"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                  Role
                </span>
                {role.role_name === "super_admin" && (
                  <Lock className="h-3 w-3 text-primary" />
                )}
              </div>
              <h3 className="text-xs font-bold text-ink-primary truncate">
                {role.display_name}
              </h3>
              <p className="text-[10px] text-ink-secondary mt-1">
                {count} {count === 1 ? "assigned user" : "assigned users"}
              </p>
            </button>
          );
        })}
      </div>

      {/* Role Metadata & Protection Notice */}
      <Card>
        <CardHeader className="py-4 px-5 border-b border-border">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm font-semibold">
                  {activeRoleMeta?.display_name} Permissions Matrix
                </CardTitle>
                <Badge
                  variant={isSuperAdmin ? "default" : "secondary"}
                  className="text-[10px]"
                >
                  {isSuperAdmin ? "System Protected" : "Customizable"}
                </Badge>
              </div>
              <CardDescription className="text-xs text-ink-secondary mt-1">
                {activeRoleMeta?.role_description}
              </CardDescription>
            </div>

            {isSuperAdmin && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-soft-green text-[11px] text-[#426C5B] border border-[#D5E3DA]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Super Admin retains full non-revocable permissions by architecture design.</span>
              </div>
            )}
          </div>
        </CardHeader>

        {/* Permission Matrix Table */}
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[180px]">Application Module</TableHead>
                {PERMISSION_ACTIONS.map((action) => (
                  <TableHead key={action} className="text-center text-[11px] capitalize">
                    {action}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {MODULE_NAMES.map((mod) => (
                <TableRow key={mod} className="hover:bg-[#FAFBFA]">
                  <TableCell className="font-semibold text-xs text-ink-primary">
                    <div className="flex items-center gap-2">
                      <Layers className="h-3.5 w-3.5 text-ink-muted" />
                      <span>{mod}</span>
                    </div>
                  </TableCell>

                  {PERMISSION_ACTIONS.map((action) => {
                    const isGranted = activeMatrix?.[mod]?.[action] ?? false;

                    return (
                      <TableCell key={action} className="text-center p-2">
                        <button
                          type="button"
                          onClick={() => togglePermission(mod, action)}
                          disabled={isSuperAdmin}
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                            isGranted
                              ? "bg-soft-green text-[#315B49] hover:bg-[#D5E3DA]"
                              : "bg-[#F3F4F3] text-ink-muted hover:bg-[#EAEBEA]"
                          } ${isSuperAdmin ? "cursor-not-allowed opacity-90" : "cursor-pointer"}`}
                          title={`${action} on ${mod}: ${isGranted ? "Granted" : "Denied"}`}
                        >
                          {isGranted ? (
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          ) : (
                            <span className="text-xs text-ink-muted">—</span>
                          )}
                        </button>
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
