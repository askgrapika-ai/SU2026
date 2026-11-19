"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  Award,
  Search,
  Filter,
  Download,
  Printer,
  RotateCcw,
  Users,
  Building2,
  Calendar,
  Clock,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { CompetitionReportItem } from "@/types/reports";
import { getCompetitionAnalyticsReportAction } from "@/lib/reports/actions";
import { toast } from "@/lib/toast";

interface CompetitionReportsViewProps {
  initialItems: CompetitionReportItem[];
  totals: {
    totalCompetitions: number;
    totalParticipants: number;
  };
}

export function CompetitionReportsView({ initialItems, totals }: CompetitionReportsViewProps) {
  const [items, setItems] = useState<CompetitionReportItem[]>(initialItems);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>("ALL");
  const [isPending, startTransition] = useTransition();

  const handleFilter = (day: string, q: string) => {
    startTransition(async () => {
      try {
        const res = await getCompetitionAnalyticsReportAction({
          event_day: day === "ALL" ? "ALL" : Number(day),
          search: q,
        });
        setItems(res.items);
      } catch {
        toast.error("Failed to filter competitions");
      }
    });
  };

  const handleReset = () => {
    setSelectedDay("ALL");
    setSearchQuery("");
    handleFilter("ALL", "");
  };

  const exportCSV = () => {
    const headers = [
      "Competition Code",
      "Competition Name (English)",
      "Telugu Name",
      "Event Day",
      "Format",
      "Eligible Categories",
      "Total Registrations",
      "Individual Regs",
      "Team Regs",
      "Total Participants",
      "Unique Students",
      "Institutions",
      "Schedules Count",
      "Venues",
      "Attendance Rate (%)",
      "Cutoff Status",
    ];
    const rows = items.map((c) => [
      `"${c.competition_code}"`,
      `"${c.name_english.replace(/"/g, '""')}"`,
      `"${c.name_telugu.replace(/"/g, '""')}"`,
      `"Day ${c.event_day}"`,
      c.participation_format,
      `"${c.eligible_categories.join("; ")}"`,
      c.total_registrations,
      c.individual_registrations,
      c.team_registrations,
      c.total_participants,
      c.unique_students,
      c.institutions_count,
      c.schedules_count,
      `"${c.venues_list.join("; ")}"`,
      `"${c.attendance_rate}%"`,
      c.cutoff_status,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Competition_Analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success("Competition analytics report CSV downloaded");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold">
                <Award className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Competition Participation Analytics</h1>
            </div>
            <p className="text-xs text-slate-500">
              Per-competition analysis across all 14 official cultural contests, total participants, unique students, and cutoff availability.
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
            <Button size="sm" onClick={exportCSV} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold">
              <Download className="h-3.5 w-3.5 mr-1" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Live Metrics Summary Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Competitions</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{totals.totalCompetitions}</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase">Total Headcount</span>
            <p className="text-xl font-bold text-emerald-900 mt-0.5">{totals.totalParticipants}</p>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-200/80">
            <span className="text-[11px] font-semibold text-blue-700 uppercase">Filtered Competitions</span>
            <p className="text-xl font-bold text-blue-900 mt-0.5">{items.length}</p>
          </div>
          <div className="p-3 rounded-lg bg-purple-50 border border-purple-200/80">
            <span className="text-[11px] font-semibold text-purple-700 uppercase">Festival Days</span>
            <p className="text-xl font-bold text-purple-900 mt-0.5">3 Days (Dec 17-19)</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              type="text"
              placeholder="Search competitions by code (e.g. COMP-01) or name in English/Telugu..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                handleFilter(selectedDay, e.target.value);
              }}
              className="pl-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedDay}
              onChange={(e) => {
                setSelectedDay(e.target.value);
                handleFilter(e.target.value, searchQuery);
              }}
              className="text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Event Days (1 - 3)</option>
              <option value="1">Day 1 (17 Dec 2026)</option>
              <option value="2">Day 2 (18 Dec 2026)</option>
              <option value="3">Day 3 (19 Dec 2026)</option>
            </select>

            <Button variant="outline" size="sm" onClick={handleReset} className="text-xs text-slate-600 border-slate-300">
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Competition Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-3">#</th>
                <th className="p-3">Competition</th>
                <th className="p-3">Day & Format</th>
                <th className="p-3 text-right">Registrations</th>
                <th className="p-3 text-right">Participants</th>
                <th className="p-3 text-right">Unique Students</th>
                <th className="p-3 text-right">Institutions</th>
                <th className="p-3">Venues</th>
                <th className="p-3 text-center">Cutoff Status</th>
                <th className="p-3 text-center">Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    No competitions match the filter criteria.
                  </td>
                </tr>
              ) : (
                items.map((c, idx) => (
                  <tr key={c.competition_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{c.name_english}</div>
                      <div className="text-[11px] text-slate-500">{c.name_telugu}</div>
                      <span className="font-mono text-[10px] text-indigo-700 font-semibold">{c.competition_code}</span>
                    </td>
                    <td className="p-3">
                      <Badge variant="outline" className="text-[10px] bg-slate-50 text-slate-700">
                        Day {c.event_day}
                      </Badge>
                      <div className="text-[10px] text-slate-500 mt-1">{c.participation_format}</div>
                    </td>
                    <td className="p-3 text-right font-bold text-slate-900">
                      {c.total_registrations}
                      <span className="text-[10px] font-normal text-slate-400 block">
                        ({c.individual_registrations} ind, {c.team_registrations} grp)
                      </span>
                    </td>
                    <td className="p-3 text-right font-bold text-emerald-800">{c.total_participants}</td>
                    <td className="p-3 text-right font-semibold text-blue-800">{c.unique_students}</td>
                    <td className="p-3 text-right font-medium text-slate-800">{c.institutions_count}</td>
                    <td className="p-3 text-slate-700 max-w-[150px] truncate" title={c.venues_list.join(", ")}>
                      {c.venues_list.length > 0 ? c.venues_list.join(", ") : "Unscheduled"}
                    </td>
                    <td className="p-3 text-center">
                      <Badge
                        variant="outline"
                        className={`text-[9px] font-semibold ${
                          c.cutoff_status === "OPEN"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                            : c.cutoff_status === "CLOSING_SOON"
                            ? "bg-amber-50 text-amber-700 border-amber-300"
                            : "bg-slate-100 text-slate-700 border-slate-300"
                        }`}
                      >
                        {c.cutoff_status}
                      </Badge>
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-14 h-2 bg-slate-100 rounded-full overflow-hidden shrink-0 print:hidden">
                          <div
                            className={`h-full rounded-full ${
                              c.attendance_rate >= 75 ? "bg-emerald-600" : c.attendance_rate >= 50 ? "bg-amber-500" : "bg-rose-500"
                            }`}
                            style={{ width: `${c.attendance_rate}%` }}
                          />
                        </div>
                        <span className="font-bold text-slate-900 text-xs">{c.attendance_rate}%</span>
                      </div>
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
