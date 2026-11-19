import React from "react";
import {
  Building2,
  GraduationCap,
  Users,
  ClipboardList,
  Trophy,
  Calendar,
  Layers,
  Sparkles,
  Info,
  Clock,
  Activity,
  CalendarClock,
  ArrowRight,
} from "lucide-react";
import { OverviewCard } from "@/components/dashboard/overview-card";
import { DashboardSection } from "@/components/dashboard/dashboard-section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { EVENT_INFO, INITIAL_COMPETITIONS } from "@/lib/constants";
import { DashboardCutoffWidget } from "@/components/cutoffs/dashboard-cutoff-widget";
import Link from "next/link";

export default function DashboardPage() {
  const day1Comps = INITIAL_COMPETITIONS.filter((c) => c.day === "Day 1");
  const day2Comps = INITIAL_COMPETITIONS.filter((c) => c.day === "Day 2");
  const day3Comps = INITIAL_COMPETITIONS.filter((c) => c.day === "Day 3");

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="rounded-2xl border border-border bg-white p-6 shadow-subtle relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                {EVENT_INFO.organization}
              </span>
              <span className="text-ink-muted">·</span>
              <Badge variant="outline" className="text-[10px] text-ink-secondary">
                IST (UTC +5:30)
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink-primary">
              {EVENT_INFO.nameEnglish}
            </h1>
            <p className="text-xs sm:text-sm text-ink-secondary">
              Cultural & Traditional Competitions Management System
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-border bg-[#F8F9F8] px-4 py-2.5 text-right">
              <span className="text-[10px] uppercase font-bold tracking-wider text-ink-muted block">
                Event Dates
              </span>
              <span className="text-sm font-semibold text-ink-primary block">
                {EVENT_INFO.dates}
              </span>
              <span className="text-[11px] text-[#426C5B] font-medium block">
                3 Festival Days
              </span>
            </div>
          </div>
        </div>

        {/* Phase 1 Advisory Notice */}
        <div className="mt-5 flex items-center gap-2.5 rounded-xl bg-soft-green/60 border border-[#D5E3DA] p-3 text-xs text-[#315B49]">
          <Info className="h-4 w-4 shrink-0 text-[#426C5B]" />
          <span>
            <strong>Phase 1 Foundation Active:</strong> All UI design system tokens, responsive layouts, Supabase schema definitions, and navigation structures are loaded. Operational counts will reflect real database records once enrollment modules are implemented in subsequent phases.
          </span>
        </div>
      </div>

      {/* Phase 9 Live Cutoff Countdown Widget */}
      <DashboardCutoffWidget />

      {/* 8 Required Summary Cards */}
      <DashboardSection
        title="Event Operations Summary"
        description="Core metrics tracking institutional enrollment and student registrations"
      >
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <OverviewCard
            title="Total Institutions"
            value="0"
            note="Registered schools & colleges"
            icon={Building2}
            badge="Phase 3 Module"
            isPlaceholder={true}
          />
          <OverviewCard
            title="Total Schools"
            value="0"
            note="Primary & high schools"
            icon={Building2}
            badge="Phase 3 Module"
            isPlaceholder={true}
          />
          <OverviewCard
            title="Total Colleges"
            value="0"
            note="Junior & degree colleges"
            icon={GraduationCap}
            badge="Phase 3 Module"
            isPlaceholder={true}
          />
          <OverviewCard
            title="Total Students"
            value="0"
            note="Master student repository"
            icon={Users}
            badge="Phase 4 Module"
            isPlaceholder={true}
          />
          <OverviewCard
            title="Total Registrations"
            value="0"
            note="Pre-reg + spot desk entries"
            icon={ClipboardList}
            badge="Phase 5 Module"
            isPlaceholder={true}
          />
          <OverviewCard
            title="Total Teachers"
            value="0"
            note="Assigned coordinators"
            icon={GraduationCap}
            badge="Phase 4 Module"
            isPlaceholder={true}
          />
          <OverviewCard
            title="Total Competitions"
            value={INITIAL_COMPETITIONS.length}
            note="Configured in master catalog"
            icon={Trophy}
            badge="Phase 6 Module"
            isPlaceholder={false}
          />
          <OverviewCard
            title="Group Registrations"
            value="0"
            note="Enrolled team entries"
            icon={Layers}
            badge="Phase 5 Module"
            isPlaceholder={true}
          />
        </div>
      </DashboardSection>

      {/* Section A & Section B: Event Overview & Competition Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Section A: Event Overview */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span>Event Overview</span>
              <StatusBadge status="Scheduled" />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-border/60">
                <span className="text-ink-secondary">Event Dates</span>
                <span className="font-semibold text-ink-primary">{EVENT_INFO.dates}</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-border/60">
                <span className="text-ink-secondary">Duration</span>
                <span className="font-semibold text-ink-primary">3 Days (Thu–Sat)</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-border/60">
                <span className="text-ink-secondary">Total Competitions</span>
                <span className="font-semibold text-ink-primary">14 Cultural Events</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-border/60">
                <span className="text-ink-secondary">Target Age Groups</span>
                <span className="font-semibold text-ink-primary">5 Categories (LKG to PG)</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-border/60">
                <span className="text-ink-secondary">System Cutoff Rule</span>
                <span className="font-semibold text-primary">T - 10 Minutes</span>
              </div>
            </div>

            <div className="rounded-xl bg-[#F7F8F6] p-3 text-xs text-ink-secondary space-y-1">
              <div className="font-semibold text-ink-primary">Official Contact</div>
              <div>Akondi Simhachalam Services Trust</div>
              <div className="text-[11px] text-ink-muted">Phone: {EVENT_INFO.contact}</div>
            </div>
          </CardContent>
        </Card>

        {/* Section B: Competition Overview by Day */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">
                Competition Catalog (14 Initial Competitions)
              </CardTitle>
              <Link
                href="/competitions"
                className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
              >
                <span>View all</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Day 1 */}
              <div className="rounded-xl border border-border p-3.5 bg-[#FAFBFA] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-primary">Day 1</span>
                  <Badge variant="outline" className="text-[10px]">
                    17 Dec
                  </Badge>
                </div>
                <div className="text-[11px] text-ink-secondary">5 Competitions</div>
                <ul className="space-y-1.5 pt-1 text-xs">
                  {day1Comps.map((c) => (
                    <li key={c.code} className="truncate text-ink-primary">
                      • {c.englishName}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Day 2 */}
              <div className="rounded-xl border border-border p-3.5 bg-[#FAFBFA] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-primary">Day 2</span>
                  <Badge variant="outline" className="text-[10px]">
                    18 Dec
                  </Badge>
                </div>
                <div className="text-[11px] text-ink-secondary">4 Competitions</div>
                <ul className="space-y-1.5 pt-1 text-xs">
                  {day2Comps.map((c) => (
                    <li key={c.code} className="truncate text-ink-primary">
                      • {c.englishName}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Day 3 */}
              <div className="rounded-xl border border-border p-3.5 bg-[#FAFBFA] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-primary">Day 3</span>
                  <Badge variant="outline" className="text-[10px]">
                    19 Dec
                  </Badge>
                </div>
                <div className="text-[11px] text-ink-secondary">5 Competitions</div>
                <ul className="space-y-1.5 pt-1 text-xs">
                  {day3Comps.map((c) => (
                    <li key={c.code} className="truncate text-ink-primary">
                      • {c.englishName}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section C: Registration Overview */}
      <DashboardSection
        title="Registration Overview"
        description="Dual-channel enrollment tracking across Pre-Registration and Spot Desks"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="text-xs font-medium text-ink-secondary">Pre-Registrations</div>
            <div className="text-2xl font-bold text-ink-primary mt-1">0</div>
            <p className="text-[11px] text-ink-muted mt-1">
              Advance institution batches
            </p>
          </Card>
          <Card className="p-4">
            <div className="text-xs font-medium text-ink-secondary">Spot Registrations</div>
            <div className="text-2xl font-bold text-ink-primary mt-1">0</div>
            <p className="text-[11px] text-ink-muted mt-1">
              On-ground event desk entries
            </p>
          </Card>
          <Card className="p-4">
            <div className="text-xs font-medium text-ink-secondary">Individual Entries</div>
            <div className="text-2xl font-bold text-ink-primary mt-1">0</div>
            <p className="text-[11px] text-ink-muted mt-1">
              Single-participant entries
            </p>
          </Card>
          <Card className="p-4">
            <div className="text-xs font-medium text-ink-secondary">Group Teams</div>
            <div className="text-2xl font-bold text-ink-primary mt-1">0</div>
            <p className="text-[11px] text-ink-muted mt-1">
              Multi-member cultural squads
            </p>
          </Card>
        </div>
      </DashboardSection>

      {/* Section D & Section E: Recent Activity & Upcoming Competitions (Placeholders) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section D: Recent Activity Placeholder */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                Recent System Activity
              </span>
              <Badge variant="outline" className="text-[10px]">
                Audit Trail
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Clock}
              title="Activity Logging Initialized"
              description="System administrative actions (student creations, schedule adjustments, manual cutoff overrides) will appear in this real-time stream upon Phase 2 authentication and logging activation."
              actionLabel="View Activity Log Schema"
              actionHref="/users/activity-logs"
            />
          </CardContent>
        </Card>

        {/* Section E: Upcoming Competitions Schedule Placeholder */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-primary" />
                Live Schedule Matrix
              </span>
              <Badge variant="outline" className="text-[10px]">
                Timeline
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Calendar}
              title="Schedules Ready for Allocation"
              description="Venue allocations across Main Stage, Secondary Stage, Halls, and Rooms will populate here once schedules are established in Phase 7."
              actionLabel="View 14 Competitions"
              actionHref="/competitions"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
