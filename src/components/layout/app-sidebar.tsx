"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight, X, ShieldAlert } from "lucide-react";
import { NAVIGATION_ITEMS } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { UserProfile } from "@/types/auth";
import { PermissionAction, RoleName } from "@/types/auth";
import { ROLE_DEFAULT_PERMISSIONS } from "@/lib/auth/permissions";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AppSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: AppSidebarProps) {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) setCurrentUser(data.user);
      })
      .catch(() => {});
  }, []);

  const role = currentUser?.role;
  const tokenSubItemActions: Record<string, PermissionAction> = {
    "/tokens": "view",
    "/tokens/generation": "create",
    "/tokens/assignment": "assign",
    "/tokens/print": "print",
    "/tokens/inventory": "view",
    "/tokens/search": "view",
    "/tokens/corrections": "reassign",
    "/tokens/reports": "view",
    "/tokens/settings": "configure",
  };
  const canSeeTokenRoute = (currentRole: RoleName, href: string) => {
    const action = tokenSubItemActions[href];
    return action
      ? ROLE_DEFAULT_PERMISSIONS[currentRole]["Token Management"][action]
      : false;
  };

  // Role-based visibility filtering
  const visibleNavItems = NAVIGATION_ITEMS.filter((item) => {
    if (!role || role === "admin" || role === "super_admin") return true;

    if (role === "printing_desk") {
      // Printing desk can access only print-oriented pages.
      return item.href === "/reports" || item.href === "/tokens";
    }

    if (role === "live_manager") {
      // Live Manager: live progression, slot adjusting, rescheduling, and LED display settings
      const allowed = ["/dashboard", "/live", "/event", "/winners", "/settings"];
      return allowed.includes(item.href);
    }

    if (role === "organization_member") {
      // Organization members (Lavanya & Tejaswi) manage Fast Spot & Pre-registration
      // Venues, Timings, LED Display, Admin Panel are managed by Admin Chanakya
      const allowed = ["/dashboard", "/students", "/registrations", "/attendance", "/institutions", "/winners", "/tokens"];
      return allowed.includes(item.href);
    }

    return true;
  }).map((item) => {
    if (role === "printing_desk" && item.href === "/reports") {
      return {
        ...item,
        subItems: item.subItems?.filter((sub) => sub.href === "/reports/judge-sheets"),
      };
    }
    if (role === "printing_desk" && item.href === "/tokens") {
      return {
        ...item,
        subItems: item.subItems?.filter((sub) => sub.href === "/tokens/print"),
      };
    }
    if (role && item.href === "/tokens") {
      return {
        ...item,
        subItems: item.subItems?.filter((sub) => canSeeTokenRoute(role, sub.href)),
      };
    }
    if (role === "live_manager" && item.href === "/event") {
      return {
        ...item,
        subItems: item.subItems?.filter((sub) =>
          ["/event/schedules", "/event/timetable", "/event/venue-schedule", "/event/timeline"].includes(sub.href)
        ),
      };
    }
    if (role === "live_manager" && item.href === "/settings") {
      return {
        ...item,
        subItems: item.subItems?.filter((sub) => sub.href === "/settings/display"),
      };
    }
    return item;
  });
  // Open submenus by default if active or track open state
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    Institutions: false,
    "Student Management": false,
    "Registration Management": false,
    "Token Management": false,
    "Teacher Management": false,
    "Competition Management": false,
    "Event Management": false,
    "Live Management": false,
    Attendance: false,
    "Reports & Analytics": false,
    "User Management": false,
    Settings: false,
  });

  const toggleSubMenu = (title: string) => {
    setOpenMenus((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  const isItemActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard" || pathname === "/";
    }
    return pathname.startsWith(href);
  };

  const isSubItemActive = (href: string) => pathname === href;

  return (
    <TooltipProvider delayDuration={150}>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#1C2B23]/40 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-50 flex flex-col border-r border-border bg-white transition-all duration-300 ease-in-out lg:z-30",
          collapsed ? "w-[68px]" : "w-[260px]",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 overflow-hidden"
            onClick={onCloseMobile}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-soft-green text-[#426C5B] font-bold text-lg shadow-xs">
              ❀
            </div>
            {!collapsed && (
              <div className="flex flex-col truncate">
                <span className="text-xs font-bold leading-tight text-ink-primary truncate">
                  Bharatiya Samskruti
                </span>
                <span className="text-[10px] text-ink-secondary truncate">
                  Utsav 2026 · Management
                </span>
              </div>
            )}
          </Link>

          {/* Mobile Close Button */}
          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-muted lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Label */}
        {!collapsed && (
          <div className="px-5 pt-4 pb-1">
            <span className="text-[10px] font-bold tracking-widest text-[#A0AAA3] uppercase">
              Operations Menu
            </span>
          </div>
        )}

        {/* Scrollable Navigation Items */}
        <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item.href);
            const hasSub = item.subItems && item.subItems.length > 0;
            const isOpen = openMenus[item.title];

            if (collapsed) {
              return (
                <Tooltip key={item.title}>
                  <TooltipTrigger asChild>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex h-10 w-10 mx-auto items-center justify-center rounded-xl transition-colors",
                        active
                          ? "bg-soft-green text-[#315B49] font-semibold"
                          : "text-ink-secondary hover:bg-[#F4F6F3] hover:text-ink-primary"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    <p className="font-medium text-xs">{item.title}</p>
                  </TooltipContent>
                </Tooltip>
              );
            }

            return (
              <div key={item.title} className="space-y-0.5">
                {hasSub ? (
                  <button
                    type="button"
                    onClick={() => toggleSubMenu(item.title)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors text-left",
                      active
                        ? "bg-soft-green/60 text-[#315B49]"
                        : "text-[#59645E] hover:bg-[#F4F6F3] hover:text-ink-primary"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-[#426C5B]" : "text-[#829087]"
                        )}
                      />
                      <span className="truncate">{item.title}</span>
                    </div>
                    {isOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    )}
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    onClick={onCloseMobile}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors",
                      active
                        ? "bg-soft-green text-[#315B49] font-semibold shadow-xs"
                        : "text-[#59645E] hover:bg-[#F4F6F3] hover:text-ink-primary"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-[#426C5B]" : "text-[#829087]"
                        )}
                      />
                      <span className="truncate">{item.title}</span>
                    </div>
                  </Link>
                )}

                {/* Sub-menu Items */}
                {hasSub && isOpen && (
                  <div className="ml-5 pl-2 border-l border-border space-y-0.5 py-1">
                    {item.subItems?.map((sub) => {
                      const subActive = isSubItemActive(sub.href);
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={onCloseMobile}
                          className={cn(
                            "flex items-center rounded-lg px-2.5 py-1.5 text-[11px] transition-colors",
                            subActive
                              ? "font-semibold text-[#315B49] bg-soft-green/70"
                              : "text-ink-secondary hover:text-ink-primary hover:bg-[#F4F6F3]"
                          )}
                        >
                          <span className="truncate">{sub.title}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Sidebar Footer */}
        {!collapsed && (
          <div className="shrink-0 p-3 border-t border-border">
            <div className="rounded-xl bg-[#F5F7F4] p-3 text-[11px] text-[#52625A]">
              <span className="text-[9px] font-bold tracking-wider text-ink-muted uppercase block">
                Event Schedule
              </span>
              <strong className="block text-xs font-semibold text-ink-primary mt-0.5">
                17–19 Dec 2026
              </strong>
              <span className="text-[10px] text-ink-secondary block">
                3 Days · Asia/Kolkata (IST)
              </span>
            </div>
          </div>
        )}
      </aside>
    </TooltipProvider>
  );
}
