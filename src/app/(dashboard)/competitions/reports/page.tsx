"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  ArrowLeft,
  Trophy,
  Calendar,
  Users,
  MapPin,
  Download,
  Printer,
  Layers,
  GraduationCap,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CompetitionReportsData } from "@/types/competition";
import { getCompetitionReportsAction, getCompetitionsAction } from "@/lib/competitions/actions";
import { Competition } from "@/types/competition";

export default function CompetitionReportsPage() {
  const [isPending, startTransition] = useTransition();
  const [reportData, setReportData] = useState<CompetitionReportsData | null>(null);
  const [competitions, setCompetitions] = useState<Competition[]>([]);

  useEffect(() => {
    startTransition(async () => {
      const [repRes, compRes] = await Promise.all([
        getCompetitionReportsAction(),
        getCompetitionsAction({ limit: 100 }),
      ]);

      if (repRes.success && repRes.data) {
        setReportData(repRes.data);
      }
      if (compRes.success && compRes.competitions) {
        setCompetitions(compRes.competitions);
      }
    });
  }, []);

  const handleExportCSV = () => {
    if (!reportData) return;

    const headers = [
      "Competition Code",
      "Competition Name",
      "Event Day",
      "Participation Format",
      "Assigned Venue",
      "Total Registrations",
      "Total Students",
      "Registered Teams",
      "Teacher Coordinators",
    ];

    const rows = competitions.map((c) => [
      c.competition_code,
      `"${c.name_english} (${c.name_telugu})"`,
      `Day ${c.event_day}`,
      c.participation_format,
      `"${c.venue_name || "Unassigned"}"`,
      c.registrations_count || 0,
      c.students_count || 0,
      c.teams_count || 0,
      c.coordinators_count || 0,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Competition_Analysis_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!reportData) {
    return (
      <div className="py-20 text-center text-xs text-ink-secondary">
        <FileSpreadsheet className="h-8 w-8 mx-auto mb-2 text-[#829B91]/50 animate-pulse" />
        Generating comprehensive competition reports...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href="/competitions"
              className="text-xs text-ink-secondary hover:text-[#426C5B] flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="h-3 w-3" />
              Competitions
            </Link>
            <span className="text-ink-secondary text-xs">•</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-soft-green text-[#426C5B] border border-[#829B91]/30">
              Analytics & Auditing
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
            <FileSpreadsheet className="h-6 w-6 text-[#426C5B]" />
            Competition Reports & Participation Analytics
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Cross-tabulated analysis of event days, formats, registrations, student categories, and custom venue assignments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="text-xs h-9 border-border"
          >
            <Printer className="mr-1.5 h-3.5 w-3.5 text-ink-secondary" />
            Print Report
          </Button>
          <Button
            size="sm"
            onClick={handleExportCSV}
            className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-9 shadow-xs"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Printable Title for Print Mode */}
      <div className="hidden print:block mb-4">
        <h1 className="text-xl font-bold text-ink-primary">Bharatiya Samskruti Utsav 2026</h1>
        <h2 className="text-sm font-semibold text-[#426C5B]">Competition Master Analytics & Registration Report</h2>
        <div className="text-xs text-ink-secondary mt-1">Generated: {new Date().toLocaleString()}</div>
      </div>

      {/* 10 Key Metrics Banner */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="text-[11px] text-ink-secondary flex items-center justify-between">
            <span>Total Catalog</span>
            <Trophy className="h-3.5 w-3.5 text-[#426C5B]" />
          </div>
          <div className="text-xl font-bold text-ink-primary mt-1">{reportData.total_competitions}</div>
          <div className="text-[10px] text-ink-secondary">Official Contests</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="text-[11px] text-ink-secondary flex items-center justify-between">
            <span>Day 1 Contests</span>
            <Calendar className="h-3.5 w-3.5 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-blue-700 mt-1">{reportData.day1_competitions}</div>
          <div className="text-[10px] text-ink-secondary">17 Dec 2026</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="text-[11px] text-ink-secondary flex items-center justify-between">
            <span>Day 2 Contests</span>
            <Calendar className="h-3.5 w-3.5 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-amber-700 mt-1">{reportData.day2_competitions}</div>
          <div className="text-[10px] text-ink-secondary">18 Dec 2026</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="text-[11px] text-ink-secondary flex items-center justify-between">
            <span>Day 3 Contests</span>
            <Calendar className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-emerald-700 mt-1">{reportData.day3_competitions}</div>
          <div className="text-[10px] text-ink-secondary">19 Dec 2026</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="text-[11px] text-ink-secondary flex items-center justify-between">
            <span>Custom Venues</span>
            <MapPin className="h-3.5 w-3.5 text-purple-600" />
          </div>
          <div className="text-xl font-bold text-purple-700 mt-1">{reportData.total_assigned_venues}</div>
          <div className="text-[10px] text-ink-secondary">Linked to Contests</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="text-[11px] text-ink-secondary flex items-center justify-between">
            <span>Individual Format</span>
            <Users className="h-3.5 w-3.5 text-indigo-600" />
          </div>
          <div className="text-xl font-bold text-indigo-700 mt-1">{reportData.individual_competitions}</div>
          <div className="text-[10px] text-ink-secondary">Solo Performances</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="text-[11px] text-ink-secondary flex items-center justify-between">
            <span>Group Format</span>
            <Layers className="h-3.5 w-3.5 text-rose-600" />
          </div>
          <div className="text-xl font-bold text-rose-700 mt-1">{reportData.group_competitions}</div>
          <div className="text-[10px] text-ink-secondary">Team Contests</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="text-[11px] text-ink-secondary flex items-center justify-between">
            <span>Flexible Format</span>
            <Layers className="h-3.5 w-3.5 text-teal-600" />
          </div>
          <div className="text-xl font-bold text-teal-700 mt-1">{reportData.both_format_competitions}</div>
          <div className="text-[10px] text-ink-secondary">Indiv & Group</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="text-[11px] text-ink-secondary flex items-center justify-between">
            <span>Active Status</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
          </div>
          <div className="text-xl font-bold text-green-700 mt-1">{reportData.active_competitions}</div>
          <div className="text-[10px] text-ink-secondary">Operational</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-border shadow-xs">
          <div className="text-[11px] text-ink-secondary flex items-center justify-between">
            <span>Total Entries</span>
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#426C5B]" />
          </div>
          <div className="text-xl font-bold text-[#426C5B] mt-1">{reportData.total_registrations_across_competitions}</div>
          <div className="text-[10px] text-ink-secondary">Across All Contests</div>
        </div>
      </div>

      {/* Middle Analytical Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Day-wise Schedule Breakdown */}
        <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#426C5B]" />
            Competitions By Event Day
          </h2>
          <div className="space-y-2.5">
            {reportData.competitions_by_day.map((d) => (
              <div key={d.event_day} className="p-3 rounded-lg border border-border bg-[#FAFCFB] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-ink-primary">
                    Day {d.event_day} ({d.event_date})
                  </span>
                  <span className="font-mono text-xs font-bold text-[#426C5B]">
                    {d.count} contests
                  </span>
                </div>
                <div className="text-[11px] text-ink-secondary flex flex-wrap gap-1 pt-1">
                  {d.competitions.map((c) => (
                    <span key={c.code} className="px-1.5 py-0.5 rounded bg-gray-100 text-[10px]">
                      {c.code}: {c.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category-wise Distribution Breakdown */}
        <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[#426C5B]" />
            Eligibility By Student Category
          </h2>
          <div className="space-y-2.5">
            {reportData.competitions_by_category.map((cat) => (
              <div key={cat.category_name} className="p-3 rounded-lg border border-border bg-[#FAFCFB] flex items-center justify-between">
                <div>
                  <div className="font-bold text-xs text-ink-primary">{cat.category_name}</div>
                  <div className="text-[10px] text-ink-secondary">Permitted in festival</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-[#426C5B]">{cat.count}</div>
                  <div className="text-[10px] text-ink-secondary">Eligible Contests</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Custom Venue Assignment Distribution */}
        <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#426C5B]" />
            Custom Venue Utilization
          </h2>
          {reportData.competitions_by_venue.length === 0 ? (
            <div className="p-4 rounded-lg bg-[#F8FAF9] border border-dashed border-border text-center text-xs text-ink-secondary">
              No custom venues assigned to competitions yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {reportData.competitions_by_venue.map((v) => (
                <div key={v.venue_id} className="p-3 rounded-lg border border-border bg-[#FAFCFB] flex items-center justify-between">
                  <div className="font-semibold text-xs text-ink-primary">{v.venue_name}</div>
                  <div className="font-mono text-xs font-bold text-[#426C5B]">{v.count} contests</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Comprehensive Catalog & Registration Summary Table */}
      <div className="bg-white rounded-xl border border-border shadow-xs overflow-hidden">
        <div className="p-4 border-b border-border bg-[#FAFCFB] flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-primary flex items-center gap-1.5">
            <Trophy className="h-4 w-4 text-[#426C5B]" />
            Master Competition & Registration Summary
          </h2>
          <span className="text-xs text-ink-secondary">
            Cross-referenced with Phase 5 Registrations & Phase 6 Teacher Assignments
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-ink-primary border-collapse">
            <thead>
              <tr className="border-b border-border bg-[#F5F7F6] text-ink-secondary font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Competition Name</th>
                <th className="py-3 px-4 text-center">Day Track</th>
                <th className="py-3 px-4 text-center">Format</th>
                <th className="py-3 px-4">Assigned Venue</th>
                <th className="py-3 px-4 text-center">Registrations</th>
                <th className="py-3 px-4 text-center">Enrolled Students</th>
                <th className="py-3 px-4 text-center">Group Teams</th>
                <th className="py-3 px-4 text-center">Coordinators</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {competitions.map((comp) => (
                <tr key={comp.id} className="hover:bg-[#F9FAF9] transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-[#426C5B]">
                    <Link href={`/competitions/${comp.id}`} className="hover:underline">
                      {comp.competition_code}
                    </Link>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-ink-primary text-xs">
                      {comp.name_english}
                    </div>
                    <div className="text-[11px] text-[#426C5B] font-medium font-sans">
                      {comp.name_telugu}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                        comp.event_day === 1
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : comp.event_day === 2
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      Day {comp.event_day}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    <span className="text-[10px] text-ink-secondary font-medium">
                      {comp.participation_format}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {comp.venue_name ? (
                      <div className="text-xs text-[#426C5B] font-medium flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {comp.venue_name}
                      </div>
                    ) : (
                      <span className="text-[11px] text-ink-secondary italic">Unassigned</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-ink-primary">
                    {comp.registrations_count || 0}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-blue-700">
                    {comp.students_count || 0}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-purple-700">
                    {comp.teams_count || 0}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-emerald-700">
                    {comp.coordinators_count || 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
