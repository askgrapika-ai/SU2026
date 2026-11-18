"use client";

import React from "react";
import Link from "next/link";
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  Search,
  ExternalLink,
} from "lucide-react";
import { SearchInput } from "@/components/shared/search-input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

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
            Phase 1 Active
          </Badge>
        </div>
      </div>

      {/* Center Global Search (Visual Foundation) */}
      <div className="w-full max-w-xs md:max-w-md mx-4">
        <SearchInput
          placeholder="Search students, institutions, competitions... (Phase 1 preview)"
          readOnly
          onClick={() => {}}
        />
      </div>

      {/* Right User & Live Display Controls */}
      <div className="flex items-center gap-2 md:gap-3">
        {/* Public Live Display Shortcut */}
        <Link
          href="/display/main"
          target="_blank"
          className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-border bg-[#FAFBFA] px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary hover:bg-muted transition-colors"
        >
          <span>LED Board</span>
          <ExternalLink className="h-3 w-3" />
        </Link>

        {/* Notifications (Visual Foundation) */}
        <Button
          variant="ghost"
          size="icon"
          className="relative text-ink-secondary h-8 w-8 rounded-lg"
          aria-label="System notifications"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
        </Button>

        {/* User Profile Area */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-muted transition-colors text-left focus:outline-none">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white font-semibold text-xs shadow-xs">
                AD
              </div>
              <div className="hidden md:block">
                <span className="block text-xs font-semibold leading-tight text-ink-primary">
                  Administrator
                </span>
                <span className="block text-[10px] text-ink-muted">
                  Super Admin
                </span>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="font-semibold text-xs">Admin Session</div>
              <div className="text-[10px] text-ink-muted">Super Administrator</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="text-xs cursor-pointer">
              <Link href="/users">Organization Members</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="text-xs cursor-pointer">
              <Link href="/users/roles">Roles & Permissions</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="text-xs cursor-pointer">
              <Link href="/users/activity-logs">Activity Logs</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-xs text-status-error cursor-pointer"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
                window.location.href = "/login";
              }}
            >
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
