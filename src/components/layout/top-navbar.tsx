"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  Search,
  ExternalLink,
  Shield,
  User,
  LogOut,
  ArrowRightLeft,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import { SearchInput } from "@/components/shared/search-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { UserProfile, RoleName } from "@/types/auth";
import { switchDevRoleAction } from "@/lib/auth/actions";

interface TopNavbarProps {
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onOpenMobileSidebar: () => void;
}

export function TopNavbar({
  sidebarCollapsed,
  onToggleSidebar,
  onOpenMobileSidebar,
}: TopNavbarProps) {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  // Role Switch Password Dialog State
  const [switchDialogOpen, setSwitchDialogOpen] = useState(false);
  const [switchTarget, setSwitchTarget] = useState<{ role: RoleName; label: string } | null>(null);
  const [switchPassword, setSwitchPassword] = useState("");
  const [showSwitchPass, setShowSwitchPass] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [switchLoading, setSwitchLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) setCurrentUser(data.user);
      })
      .catch(() => {});
  }, []);

  const promptRoleSwitch = (role: RoleName, label: string) => {
    setSwitchTarget({ role, label });
    setSwitchPassword("");
    setSwitchError(null);
    setShowSwitchPass(false);
    setSwitchDialogOpen(true);
  };

  const handleConfirmRoleSwitch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!switchTarget) return;
    setSwitchLoading(true);
    setSwitchError(null);

    try {
      const res = await switchDevRoleAction(switchTarget.role, switchPassword);
      if (!res.success) {
        setSwitchError(res.error || "Incorrect password. Authorization failed.");
        setSwitchLoading(false);
      } else {
        setSwitchDialogOpen(false);
        setCurrentUser(res.user || null);
        window.location.reload();
      }
    } catch {
      setSwitchError("Network error verifying password.");
      setSwitchLoading(false);
    }
  };

  const isAdmin = currentUser?.role === "admin" || currentUser?.role === "super_admin";
  const userInitials = currentUser?.full_name
    ? currentUser.full_name.slice(0, 2).toUpperCase()
    : "CK";

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border bg-white/95 px-4 md:px-6 backdrop-blur-md">
      {/* Left controls */}
      <div className="flex items-center gap-3">
        {/* Mobile toggle */}
        <button
          onClick={onOpenMobileSidebar}
          className="rounded-lg p-2 text-ink-secondary hover:bg-muted lg:hidden"
          aria-label="Open mobile menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Desktop collapse toggle */}
        <button
          onClick={onToggleSidebar}
          className="hidden rounded-lg p-2 text-ink-secondary hover:bg-muted lg:block"
          aria-label="Toggle sidebar collapse"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        {/* Active Workspace Label */}
        <div className="hidden sm:flex items-center gap-2">
          <span className="text-xs font-semibold text-ink-primary">
            Event Management Console
          </span>
          <Badge variant="secondary" className="text-[10px] py-0 px-2 font-normal">
            {currentUser?.role_display_name || "Admin"}
          </Badge>
        </div>
      </div>

      {/* Center Global Search (Visual Foundation) */}
      <div className="w-full max-w-xs md:max-w-md mx-4">
        <SearchInput
          placeholder="Search students, institutions, competitions..."
          readOnly
          onClick={() => {}}
        />
      </div>

      {/* Right User & Live Display Controls */}
      <div className="flex items-center gap-2 md:gap-3">
        {/* Workstation Lock Button (When leaving laptop) */}
        <button
          onClick={() => {
            if (typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("bsu_lock_workstation"));
            }
          }}
          title="Lock Workstation (Alt+L) when leaving laptop"
          className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 hover:border-amber-400 transition-colors shadow-xs"
        >
          <Lock className="h-3.5 w-3.5 text-amber-600" />
          <span className="hidden sm:inline">Lock Screen</span>
        </button>

        {/* Public Live Display Shortcut */}
        <Link
          href="/display/main"
          target="_blank"
          className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-border bg-[#FAFBFA] px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary hover:bg-muted transition-colors"
        >
          <span>LED Board</span>
          <ExternalLink className="h-3 w-3" />
        </Link>

        {/* User Profile Area */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              id="user-profile-menu-button"
              className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-muted transition-colors text-left focus:outline-none"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#426C5B] text-white font-black text-xs shadow-xs">
                {userInitials}
              </div>
              <div className="hidden md:block">
                <span className="block text-xs font-bold leading-tight text-ink-primary">
                  {currentUser?.full_name || "Chanakya"}
                </span>
                <span className="block text-[10px] text-ink-muted">
                  {currentUser?.role_display_name || "Admin"}
                </span>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>
              <div className="font-bold text-xs">{currentUser?.full_name || "Chanakya"}</div>
              <div className="text-[10px] text-ink-muted">{currentUser?.email || "chanakya@akonditrust.com"}</div>
              <div className="mt-1 text-[10px] inline-flex items-center gap-1 font-semibold text-[#426C5B] bg-[#E8F0EB] px-2 py-0.5 rounded-md">
                Role: {currentUser?.role_display_name || "Admin (Chanakya)"}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />

            {/* Admin only management pages */}
            {isAdmin && (
              <>
                <DropdownMenuItem asChild className="text-xs cursor-pointer">
                  <Link href="/users">Organization Members (Admin Panel)</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="text-xs cursor-pointer">
                  <Link href="/users/roles">Roles & Permissions</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="text-xs cursor-pointer">
                  <Link href="/users/activity-logs">Activity Logs</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}

            {/* Quick Testing Role Switch (Protected with Password) */}
            <DropdownMenuLabel className="text-[10px] uppercase font-bold text-slate-400">
              Switch Role (Password Protected)
            </DropdownMenuLabel>
            <DropdownMenuItem
              className="text-xs cursor-pointer flex items-center justify-between"
              onClick={() => promptRoleSwitch("super_admin", "👑 Chanakya (Super Admin)")}
            >
              <span>Chanakya (Super Admin)</span>
              {currentUser?.role === "super_admin" && <span className="text-xs text-emerald-600 font-bold">✓</span>}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-xs cursor-pointer flex items-center justify-between"
              onClick={() => promptRoleSwitch("organization_member", "📋 Lavanya / Tejaswi (Org Member)")}
            >
              <span>Lavanya / Tejaswi (Org Member)</span>
              {currentUser?.role === "organization_member" && <span className="text-xs text-emerald-600 font-bold">✓</span>}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-xs cursor-pointer flex items-center justify-between"
              onClick={() => promptRoleSwitch("live_manager", "🎙️ Live Manager (Stages & LED)")}
            >
              <span>Live Manager (Stages & LED)</span>
              {currentUser?.role === "live_manager" && <span className="text-xs text-emerald-600 font-bold">✓</span>}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-xs cursor-pointer flex items-center justify-between"
              onClick={() => promptRoleSwitch("printing_desk", "🖨️ Printing Desk (Calling Sheets)")}
            >
              <span>Printing Desk (Calling Sheets)</span>
              {currentUser?.role === "printing_desk" && <span className="text-xs text-emerald-600 font-bold">✓</span>}
            </DropdownMenuItem>

            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-xs text-amber-800 font-semibold cursor-pointer flex items-center gap-2 hover:bg-amber-50"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("bsu_lock_workstation"));
                }
              }}
            >
              <Lock className="h-3.5 w-3.5 text-amber-600" />
              <span>Lock Workstation (Alt+L)</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-xs text-status-error cursor-pointer flex items-center gap-1.5"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
                window.location.href = "/login";
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Role Switch Password Dialog */}
      <Dialog open={switchDialogOpen} onOpenChange={setSwitchDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 mb-2">
              <Lock className="h-6 w-6" />
            </div>
            <DialogTitle className="text-base font-bold">Role Switch Authorization</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Switching session to <strong className="text-slate-800">{switchTarget?.label}</strong> requires authorized password verification.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmRoleSwitch} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Authorized Password:
              </label>
              <div className="relative">
                <Input
                  type={showSwitchPass ? "text" : "password"}
                  placeholder="Enter authorized password"
                  value={switchPassword}
                  onChange={(e) => {
                    setSwitchPassword(e.target.value);
                    setSwitchError(null);
                  }}
                  className="h-10 text-sm font-mono pr-10"
                  autoFocus
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowSwitchPass(!showSwitchPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  tabIndex={-1}
                >
                  {showSwitchPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {switchError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                <span>{switchError}</span>
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSwitchDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={switchLoading || !switchPassword}
                className="bg-[#426C5B] hover:bg-[#325245] text-white font-bold"
              >
                {switchLoading ? "Verifying..." : "Verify & Switch Role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </header>
  );
}

