"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Filter,
  Download,
  Printer,
  RotateCcw,
  Building2,
  CheckCircle2,
  XCircle,
  Clock,
  Crown,
  MapPin,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { TeamReportItem } from "@/types/reports";
import { getTeamAnalyticsReportAction } from "@/lib/reports/actions";
import { toast } from "@/lib/toast";

interface TeamReportsViewProps {
  initialItems: TeamReportItem[];
  totals: {
    totalTeams: number;
    totalMembers: number;
    fullyPresentTeams: number;
    partiallyPresentTeams: number;
    absentTeams: number;
  };
}

export function TeamReportsView({ initialItems, totals }: TeamReportsViewProps) {
  const [items, setItems] = useState<TeamReportItem[]>(initialItems);
  const [searchQuery, setSearchQuery] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSearch = (q: string) => {
    startTransition(async () => {
      try {
        const res = await getTeamAnalyticsReportAction({ search: q });
        setItems(res.items);
      } catch {
        toast.error("Failed to filter group troupes");
      }
    });
  };

  const exportCSV = () => {
    const headers = [
      "Team Code",
      "Team Name",
      "Registration Code",
      "Competition Code",
      "Competition Name",
      "Institution Name",
      "Branch",
      "Team Leader",
      "Total Members",
      "Present Members",
      "Absent Members",
      "Summary Status",
      "Venue",
    ];
    const rows = items.map((t) => [
      t.team_code,
      `"${t.team_name.replace(/"/g, '""')}"`,
      t.registration_code,
      t.competition_code,
      `"${t.competition_name.replace(/"/g, '""')}"`,
      `"${t.institution_name.replace(/"/g, '""')}"`,
      `"${t.branch_name || "Main"}"`,
      `"${t.team_leader_name}"`,
      t.member_count,
      t.present_members,
      t.absent_members,
      t.summary_status,
      `"${t.venue_name}"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Team_Troupe_Reports_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success("Team troupe report CSV downloaded");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
                <Users className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Group & Troupe Participation Analytics</h1>
            </div>
            <p className="text-xs text-slate-500">
              Detailed tracking for singing squads, dance troupes, and drama ensembles (separating team records from member headcounts).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/reports">
              <Button variant="outline" size="sm" className="text-xs">
                &larr; Analytics Hub
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="text-xs">
              <Printer className="h-3.5 w-3.5 mr-1" />
              Print
            </Button>
            <Button size="sm" onClick={exportCSV} className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold">
              <Download className="h-3.5 w-3.5 mr-1" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Live Metrics Summary Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Teams</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{totals.totalTeams}</p>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-200/80">
            <span className="text-[11px] font-semibold text-blue-700 uppercase">Squad Members</span>
            <p className="text-xl font-bold text-blue-900 mt-0.5">{totals.totalMembers}</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase">Fully Present</span>
            <p className="text-xl font-bold text-emerald-900 mt-0.5">{totals.fullyPresentTeams}</p>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200/80">
            <span className="text-[11px] font-semibold text-amber-700 uppercase">Partially Present</span>
            <p className="text-xl font-bold text-amber-900 mt-0.5">{totals.partiallyPresentTeams}</p>
          </div>
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200/80">
            <span className="text-[11px] font-semibold text-rose-700 uppercase">Fully Absent</span>
            <p className="text-xl font-bold text-rose-900 mt-0.5">{totals.absentTeams}</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              type="text"
              placeholder="Search troupes by name, team code (e.g. TEAM-2026-00001), institution, or competition..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                handleSearch(e.target.value);
              }}
              className="pl-9 text-xs"
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery("");
              handleSearch("");
            }}
            className="text-xs text-slate-600 border-slate-300 shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" />
            Reset
          </Button>
        </CardContent>
      </Card>

      {/* Main Team Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-3">#</th>
                <th className="p-3">Troupe Identity</th>
                <th className="p-3">Competition</th>
                <th className="p-3">Institution</th>
                <th className="p-3">Team Leader</th>
                <th className="p-3 text-center">Members</th>
                <th className="p-3">Venue & Slot</th>
                <th className="p-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No group troupes match the search query.
                  </td>
                </tr>
              ) : (
                items.map((t, idx) => (
                  <tr key={t.team_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{t.team_name}</div>
                      <div className="font-mono text-[10px] text-slate-500">{t.team_code}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-slate-800">{t.competition_name}</div>
                      <div className="font-mono text-[10px] text-indigo-700">{t.competition_code}</div>
                    </td>
                    <td className="p-3 text-slate-700 max-w-[170px] truncate" title={t.institution_name}>
                      {t.institution_name}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1 font-medium text-slate-800">
                        <Crown className="h-3 w-3 text-amber-600 shrink-0" />
                        {t.team_leader_name}
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <Badge className="bg-blue-50 text-blue-900 border-blue-200 font-bold text-xs">
                        {t.member_count}
                      </Badge>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {t.present_members} pres • {t.absent_members} abs
                      </div>
                    </td>
                    <td className="p-3 text-slate-700">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[130px]">{t.venue_name}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">{t.schedule_code}</div>
                    </td>
                    <td className="p-3 text-center">
                      {t.summary_status === "PRESENT" ? (
                        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px]">
                          FULLY PRESENT
                        </Badge>
                      ) : t.summary_status === "PARTIALLY_PRESENT" ? (
                        <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[10px]">
                          PARTIAL
                        </Badge>
                      ) : t.summary_status === "ABSENT" ? (
                        <Badge className="bg-rose-100 text-rose-800 border-rose-300 text-[10px]">
                          ABSENT
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-slate-100 text-slate-600 text-[10px]">
                          NOT MARKED
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
