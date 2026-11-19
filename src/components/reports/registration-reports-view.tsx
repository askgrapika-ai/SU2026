"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  Search,
  Filter,
  Download,
  Printer,
  RotateCcw,
  Users,
  UserCheck,
  Calendar,
  Clock,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { RegistrationReportItem } from "@/types/reports";
import { getRegistrationAnalyticsReportAction } from "@/lib/reports/actions";
import { toast } from "@/lib/toast";

interface RegistrationReportsViewProps {
  initialItems: RegistrationReportItem[];
  totals: {
    totalRecords: number;
    totalIndividualRecords: number;
    totalTeamRecords: number;
    totalPreRegistrations: number;
    totalSpotRegistrations: number;
    uniqueStudentCount: number;
    totalTeamMembersCount: number;
  };
}

export function RegistrationReportsView({ initialItems, totals }: RegistrationReportsViewProps) {
  const [items, setItems] = useState<RegistrationReportItem[]>(initialItems);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>("ALL");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedFormat, setSelectedFormat] = useState<string>("ALL");
  const [isPending, startTransition] = useTransition();

  const handleFilter = (day: string, type: string, format: string, q: string) => {
    startTransition(async () => {
      try {
        const res = await getRegistrationAnalyticsReportAction({
          event_day: day === "ALL" ? "ALL" : Number(day),
          registration_type: type as any,
          participation_type: format as any,
          search: q,
        });
        setItems(res.items);
      } catch {
        toast.error("Failed to filter registrations");
      }
    });
  };

  const handleReset = () => {
    setSelectedDay("ALL");
    setSelectedType("ALL");
    setSelectedFormat("ALL");
    setSearchQuery("");
    handleFilter("ALL", "ALL", "ALL", "");
  };

  const exportCSV = () => {
    const headers = [
      "Registration Code",
      "Registration Type",
      "Participation Format",
      "Competition Code",
      "Competition Name",
      "Event Day",
      "Institution Name",
      "Participant / Troupe Name",
      "Participant Code",
      "Members Count",
      "Status",
      "Enrolled Date",
    ];
    const rows = items.map((r) => [
      `"${r.registration_code}"`,
      r.registration_type,
      r.participation_type,
      r.competition_code,
      `"${r.competition_name.replace(/"/g, '""')}"`,
      `"Day ${r.event_day}"`,
      `"${r.institution_name.replace(/"/g, '""')}"`,
      `"${r.participant_name.replace(/"/g, '""')}"`,
      r.participant_code,
      r.member_count,
      r.status,
      r.created_at,
    ]);
    const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BSU2026_Registration_Master_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success("Registration report CSV downloaded");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <FileSpreadsheet className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Registration Master Analytics</h1>
            </div>
            <p className="text-xs text-slate-500">
              Granular registration breakdown distinguishing registration records, unique individual students, teams, and squad members.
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
            <Button size="sm" onClick={exportCSV} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">
              <Download className="h-3.5 w-3.5 mr-1" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Live Metrics Summary Bar (Explicit Separation of Entities) */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <span className="text-[10px] font-semibold text-emerald-800 uppercase">Registration Records</span>
            <p className="text-xl font-bold text-emerald-950 mt-0.5">{totals.totalRecords}</p>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-200/80">
            <span className="text-[10px] font-semibold text-blue-800 uppercase">Unique Students</span>
            <p className="text-xl font-bold text-blue-950 mt-0.5">{totals.uniqueStudentCount}</p>
          </div>
          <div className="p-3 rounded-lg bg-purple-50 border border-purple-200/80">
            <span className="text-[10px] font-semibold text-purple-800 uppercase">Individual Entries</span>
            <p className="text-xl font-bold text-purple-950 mt-0.5">{totals.totalIndividualRecords}</p>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200/80">
            <span className="text-[10px] font-semibold text-amber-800 uppercase">Registered Teams</span>
            <p className="text-xl font-bold text-amber-950 mt-0.5">{totals.totalTeamRecords}</p>
          </div>
          <div className="p-3 rounded-lg bg-teal-50 border border-teal-200/80">
            <span className="text-[10px] font-semibold text-teal-800 uppercase">Team Performers</span>
            <p className="text-xl font-bold text-teal-950 mt-0.5">{totals.totalTeamMembersCount}</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[10px] font-semibold text-slate-600 uppercase">Pre-Registrations</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{totals.totalPreRegistrations}</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[10px] font-semibold text-slate-600 uppercase">Spot Registrations</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{totals.totalSpotRegistrations}</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              type="text"
              placeholder="Search by registration code (e.g. REG-2026-00001), participant name, competition, or school..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                handleFilter(selectedDay, selectedType, selectedFormat, e.target.value);
              }}
              className="pl-9 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Event Day</label>
              <select
                value={selectedDay}
                onChange={(e) => {
                  setSelectedDay(e.target.value);
                  handleFilter(e.target.value, selectedType, selectedFormat, searchQuery);
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">All Event Days (1 - 3)</option>
                <option value="1">Day 1 (17 Dec 2026)</option>
                <option value="2">Day 2 (18 Dec 2026)</option>
                <option value="3">Day 3 (19 Dec 2026)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Registration Channel</label>
              <select
                value={selectedType}
                onChange={(e) => {
                  setSelectedType(e.target.value);
                  handleFilter(selectedDay, e.target.value, selectedFormat, searchQuery);
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">All Channels (Pre & Spot)</option>
                <option value="PRE_REGISTRATION">Pre-Registrations</option>
                <option value="SPOT_REGISTRATION">Spot Registrations</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Participation Format</label>
              <select
                value={selectedFormat}
                onChange={(e) => {
                  setSelectedFormat(e.target.value);
                  handleFilter(selectedDay, selectedType, e.target.value, searchQuery);
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ALL">All Formats (Solo & Troupe)</option>
                <option value="INDIVIDUAL">Individual Solo</option>
                <option value="GROUP">Group Troupe</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button variant="outline" size="sm" onClick={handleReset} className="w-full text-xs text-slate-600 border-slate-300">
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                Reset Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Registration Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-3">#</th>
                <th className="p-3">Registration Code</th>
                <th className="p-3">Channel & Format</th>
                <th className="p-3">Participant / Troupe</th>
                <th className="p-3">Competition & Day</th>
                <th className="p-3">Institution</th>
                <th className="p-3 text-center">Performers</th>
                <th className="p-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No registrations match the selected criteria.
                  </td>
                </tr>
              ) : (
                items.map((r, idx) => (
                  <tr key={r.registration_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                    <td className="p-3 font-mono font-semibold text-slate-900">{r.registration_code}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className={`text-[9px] font-semibold ${
                            r.registration_type === "PRE_REGISTRATION"
                              ? "bg-purple-50 text-purple-700 border-purple-300"
                              : "bg-amber-50 text-amber-700 border-amber-300"
                          }`}
                        >
                          {r.registration_type === "PRE_REGISTRATION" ? "PRE-REG" : "SPOT"}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={`text-[9px] font-semibold ${
                            r.participation_type === "INDIVIDUAL"
                              ? "bg-slate-50 text-slate-700 border-slate-300"
                              : "bg-blue-50 text-blue-700 border-blue-300"
                          }`}
                        >
                          {r.participation_type}
                        </Badge>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{r.participant_name}</div>
                      <div className="font-mono text-[10px] text-slate-500">{r.participant_code}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-slate-800">{r.competition_name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {r.competition_code} • Day {r.event_day}
                      </div>
                    </td>
                    <td className="p-3 text-slate-700 max-w-[180px] truncate" title={r.institution_name}>
                      {r.institution_name}
                    </td>
                    <td className="p-3 text-center font-bold text-slate-800">{r.member_count}</td>
                    <td className="p-3 text-center">
                      <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px]">
                        {r.status}
                      </Badge>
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
