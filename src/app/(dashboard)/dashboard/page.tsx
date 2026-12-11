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
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";
import { getPersistenceStatus } from "@/lib/persistence/cloud-store";
import { getInstitutionStats } from "@/lib/institutions/store";
import { getStudentStats } from "@/lib/students/store";
import { getRegistrationStats, getRegistrations } from "@/lib/registrations/store";
import { getWinnerStats } from "@/lib/winners/store";
import { getCompetitions } from "@/lib/competitions/store";
import { INITIAL_TEACHERS } from "@/lib/teachers/store";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await ensureAppStateHydrated();

  const instStats = getInstitutionStats();
  const studentStats = getStudentStats();
  const regStats = getRegistrationStats();
  const winnerStats = getWinnerStats();
  const persistence = getPersistenceStatus();
  const allConfirmedRegs = getRegistrations({ status: "CONFIRMED", pageSize: 5000 }).data;
  const presentCount = allConfirmedRegs.filter((r) => r.attendance_status === "PRESENT").length;
  const recentLogs = INITIAL_ACTIVITY_LOGS.slice(0, 5);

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

        {/* Live System Status Notice */}
        <div
          className={`mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
            persistence.lastError
              ? "bg-rose-50 border-rose-200 text-rose-900"
              : persistence.mode === "EPHEMERAL_MEMORY"
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-soft-green/60 border-[#D5E3DA] text-[#315B49]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Info className="h-4 w-4 shrink-0" />
            <span>
              {persistence.lastError ? (
                <>
                  <strong>Cloud Database Unreachable ({persistence.lastError}):</strong> Your Supabase project may be paused or unreachable. Restore/unpause it in Supabase Dashboard or update URL/keys in{" "}
                  <Link href="/settings/database" className="underline font-semibold">Database Settings</Link> so Excel uploads persist across refreshes.
                </>
              ) : persistence.mode === "SUPABASE_CLOUD" ? (
                <>
                  <strong>Cloud Database Connected (Supabase):</strong> All Excel uploads, desk check-ins, live stages, and declared winners are permanently synced.
                </>
              ) : persistence.mode === "LOCAL_DISK" ? (
                <>
                  <strong>Local Server Storage Active:</strong> Changes are saved locally. Add Supabase credentials in{" "}
                  <Link href="/settings/database" className="underline font-semibold">Database Settings</Link> before deploying to Vercel.
                </>
              ) : (
                <>
                  <strong>Temporary Serverless Memory Mode:</strong> Connect Supabase credentials in Vercel Environment Variables so Excel uploads &amp; check-ins persist permanently.
                </>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/registrations/import"
              className="px-3 py-1.5 rounded-lg bg-[#426C5B] text-white font-semibold hover:bg-[#315B49] transition-colors"
            >
              Upload Excel Sheet
            </Link>
            <Link
              href="/registrations/pre"
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 font-semibold hover:bg-slate-50 transition-colors"
            >
              Pre-Reg Desk ({presentCount} Present)
            </Link>
          </div>
        </div>
      </div>

      {/* Phase 9 Live Cutoff Countdown Widget */}
      <DashboardCutoffWidget />

      {/* 8 Required Summary Cards */}
      <DashboardSection
        title="Event Operations Summary"
        description="Live operational metrics across institutions, students, registrations, and winners"
      >
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <OverviewCard
            title="Total Institutions"
            value={instStats.totalInstitutions}
            note={`${instStats.totalSchools} schools · ${instStats.totalColleges} colleges`}
            icon={Building2}
            badge="Live Roster"
            isPlaceholder={false}
          />
          <OverviewCard
            title="Arrived / Present"
            value={presentCount}
            note={`Out of ${regStats.confirmedRegistrations} confirmed entries`}
            icon={Users}
            badge="Check-In Desk"
            isPlaceholder={false}
          />
          <OverviewCard
            title="Total Students"
            value={studentStats.totalStudents}
            note="Master student repository"
            icon={GraduationCap}
            badge="Live"
            isPlaceholder={false}
          />
          <OverviewCard
            title="Total Registrations"
            value={regStats.totalRegistrations}
            note="Pre-reg + spot desk entries"
            icon={ClipboardList}
            badge="Live"
            isPlaceholder={false}
          />
          <OverviewCard
            title="Winners Declared"
            value={winnerStats.totalWinners}
            note={`${winnerStats.whatsappSent} WhatsApp sent`}
            icon={Trophy}
            badge="Results Desk"
            isPlaceholder={false}
          />
          <OverviewCard
            title="Total Teachers"
            value={INITIAL_TEACHERS.length}
            note="Assigned coordinators"
            icon={GraduationCap}
            badge="Coordinators"
            isPlaceholder={false}
          />
          <OverviewCard
            title="Total Competitions"
            value={getCompetitions({ limit: 500 }).total}
            note="Across 3 festival days"
            icon={Trophy}
            badge="Master Catalog"
            isPlaceholder={false}
          />
          <OverviewCard
            title="Group Registrations"
            value={regStats.groupRegistrations}
            note="Enrolled team entries"
            icon={Layers}
            badge="Teams"
            isPlaceholder={false}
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
            <div className="text-2xl font-bold text-ink-primary mt-1">{regStats.preRegistrations}</div>
            <p className="text-[11px] text-ink-muted mt-1">
              Excel &amp; advance institution batches
            </p>
          </Card>
          <Card className="p-4">
            <div className="text-xs font-medium text-ink-secondary">Spot Registrations</div>
            <div className="text-2xl font-bold text-ink-primary mt-1">{regStats.spotRegistrations}</div>
            <p className="text-[11px] text-ink-muted mt-1">
              On-ground event desk entries
            </p>
          </Card>
          <Card className="p-4">
            <div className="text-xs font-medium text-ink-secondary">Individual Entries</div>
            <div className="text-2xl font-bold text-ink-primary mt-1">{regStats.individualRegistrations}</div>
            <p className="text-[11px] text-ink-muted mt-1">
              Single-participant entries
            </p>
          </Card>
          <Card className="p-4">
            <div className="text-xs font-medium text-ink-secondary">Group Teams</div>
            <div className="text-2xl font-bold text-ink-primary mt-1">{regStats.groupRegistrations}</div>
            <p className="text-[11px] text-ink-muted mt-1">
              Multi-member cultural squads
            </p>
          </Card>
        </div>

        {/* Exact Category-Wise Registration Counts */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1">
          {regStats.byCategory.map((cat) => (
            <Link
              key={cat.categoryName}
              href={`/registrations?category=${encodeURIComponent(cat.categoryName)}&status=CONFIRMED`}
              className="rounded-xl border border-border bg-white p-3.5 hover:border-[#829B91] transition-colors"
            >
              <span className="text-[11px] font-semibold text-ink-secondary block">
                {cat.categoryName}
              </span>
              <span className="text-xl font-bold text-ink-primary mt-0.5 block">
                {cat.count}
              </span>
              <span className="text-[10px] text-[#426C5B] font-medium">
                Confirmed entries
              </span>
            </Link>
          ))}
        </div>
      </DashboardSection>

      {/* Section D & Section E: Recent Activity & Quick Festival Desks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section D: Recent Activity */}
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
            {recentLogs.length > 0 ? (
              <div className="space-y-2.5">
                {recentLogs.map((log) => (
                  <div key={log.id} className="text-xs p-2.5 rounded-lg bg-[#F7F8F6] border border-border/60">
                    <div className="flex items-center justify-between font-semibold text-ink-primary">
                      <span>{log.action} · {log.module}</span>
                      <span className="text-[10px] text-ink-muted">{log.user_name}</span>
                    </div>
                    <p className="text-[11px] text-ink-secondary mt-0.5 line-clamp-2">{log.description}</p>
                  </div>
                ))}
                <Link
                  href="/users/activity-logs"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline pt-1"
                >
                  <span>View full audit trail</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              <EmptyState
                icon={Clock}
                title="Activity Logging Active"
                description="Administrative actions (Excel imports, spot entries, check-ins, and winner declarations) appear here."
                actionLabel="View Activity Logs"
                actionHref="/users/activity-logs"
              />
            )}
          </CardContent>
        </Card>

        {/* Section E: Festival Desk Shortcuts */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-primary" />
                Festival Desks &amp; Live Displays
              </span>
              <Badge variant="outline" className="text-[10px]">
                Quick Launch
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <Link href="/registrations/import" className="p-3 rounded-xl border border-border hover:bg-soft-green/40 transition-colors">
              <div className="font-bold text-ink-primary">1. Upload Akondi Excel</div>
              <div className="text-[11px] text-ink-secondary mt-0.5">Import spreadsheet &amp; assign tokens</div>
            </Link>
            <Link href="/registrations/pre" className="p-3 rounded-xl border border-border hover:bg-soft-green/40 transition-colors">
              <div className="font-bold text-ink-primary">2. Pre-Registration Desk</div>
              <div className="text-[11px] text-ink-secondary mt-0.5">Check in arrived participants</div>
            </Link>
            <Link href="/registrations/spot" className="p-3 rounded-xl border border-border hover:bg-soft-green/40 transition-colors">
              <div className="font-bold text-ink-primary">3. Spot Registration Desk</div>
              <div className="text-[11px] text-ink-secondary mt-0.5">Fast on-ground token counter</div>
            </Link>
            <Link href="/winners" className="p-3 rounded-xl border border-border hover:bg-soft-green/40 transition-colors">
              <div className="font-bold text-ink-primary">4. Winners &amp; WhatsApp</div>
              <div className="text-[11px] text-ink-secondary mt-0.5">Assign prizes &amp; 1-click WhatsApp</div>
            </Link>
            <Link href="/display/main" target="_blank" className="p-3 rounded-xl border border-border hover:bg-soft-green/40 transition-colors">
              <div className="font-bold text-ink-primary">5. Public LED Display</div>
              <div className="text-[11px] text-ink-secondary mt-0.5">Full-screen venue monitor</div>
            </Link>
            <Link href="/live/remote" className="p-3 rounded-xl border border-border hover:bg-soft-green/40 transition-colors">
              <div className="font-bold text-ink-primary">6. 📱 Mobile LED Remote</div>
              <div className="text-[11px] text-ink-secondary mt-0.5">Control stages &amp; ticker from phone</div>
            </Link>
            <Link href="/display/qr" target="_blank" className="p-3 rounded-xl border border-border hover:bg-soft-green/40 transition-colors">
              <div className="font-bold text-ink-primary">7. Printable QR Poster</div>
              <div className="text-[11px] text-ink-secondary mt-0.5">Live mobile feed (/m) for phones</div>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
