"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  Download,
  Printer,
  Filter,
  RotateCcw,
  UserCheck,
  Users,
  GraduationCap,
  Calendar,
  Building2,
  MapPin,
  Tag,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AttendanceReportDimension,
  AttendanceReportRow,
  AttendanceFilterParams,
} from "@/types/attendance";
import { getAttendanceReportsAction } from "@/lib/attendance/actions";
import { toast } from "@/lib/toast";

interface AttendanceReportsViewProps {
  initialDimension: AttendanceReportDimension;
  initialRows: AttendanceReportRow[];
  initialTotals: {
    totalRegistered: number;
    totalPresent: number;
    totalAbsent: number;
    totalNotMarked: number;
    overallTurnout: number;
  };
  competitions: Array<{ id: string; competition_code: string; name_english: string; event_day: number }>;
  venues: Array<{ id: string; venue_name: string }>;
}

export function AttendanceReportsView({
  initialDimension,
  initialRows,
  initialTotals,
  competitions,
  venues,
}: AttendanceReportsViewProps) {
  const [dimension, setDimension] = useState<AttendanceReportDimension>(initialDimension);
  const [rows, setRows] = useState<AttendanceReportRow[]>(initialRows);
  const [totals, setTotals] = useState(initialTotals);
  const [selectedDay, setSelectedDay] = useState<string>("ALL");
  const [selectedComp, setSelectedComp] = useState<string>("ALL");
  const [selectedVenue, setSelectedVenue] = useState<string>("ALL");
  const [isPending, startTransition] = useTransition();

  const fetchReports = (dim: AttendanceReportDimension, day: string, comp: string, venue: string) => {
    startTransition(async () => {
      try {
        const res = await getAttendanceReportsAction(dim, {
          event_day: day === "ALL" ? "ALL" : Number(day),
          competition_id: comp,
          venue_id: venue,
        });
        setRows(res.rows);
        setTotals({
          totalRegistered: res.totalRegistered,
          totalPresent: res.totalPresent,
          totalAbsent: res.totalAbsent,
          totalNotMarked: res.totalNotMarked,
          overallTurnout: res.overallTurnout,
        });
      } catch {
        toast.error("Failed to generate report");
      }
    });
  };

  const handleDimensionChange = (dim: AttendanceReportDimension) => {
    setDimension(dim);
    fetchReports(dim, selectedDay, selectedComp, selectedVenue);
  };

  const handleDayChange = (day: string) => {
    setSelectedDay(day);
    fetchReports(dimension, day, selectedComp, selectedVenue);
  };

  const handleCompChange = (comp: string) => {
    setSelectedComp(comp);
    fetchReports(dimension, selectedDay, comp, selectedVenue);
  };

  const handleVenueChange = (venue: string) => {
    setSelectedVenue(venue);
    fetchReports(dimension, selectedDay, selectedComp, venue);
  };

  const handleResetFilters = () => {
    setSelectedDay("ALL");
    setSelectedComp("ALL");
    setSelectedVenue("ALL");
    fetchReports(dimension, "ALL", "ALL", "ALL");
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (rows.length === 0) {
      toast.warning("No data available to export");
      return;
    }

    const headers = [
      "Code",
      "Name",
      "Secondary Info",
      "Event Day",
      "Total Registered",
      "Present",
      "Absent",
      "Not Marked",
      "Turnout Rate (%)",
    ];

    const csvRows = [headers.join(",")];

    for (const r of rows) {
      const values = [
        `"${r.code || ""}"`,
        `"${(r.name || "").replace(/"/g, '""')}"`,
        `"${(r.secondary_info || "").replace(/"/g, '""')}"`,
        `"${r.event_day || ""}"`,
        r.total_registered,
        r.present_count,
        r.absent_count,
        r.not_marked_count,
        `"${r.turnout_rate}%"`,
      ];
      csvRows.push(values.join(","));
    }

    // Totals row
    csvRows.push(
      `"TOTAL","All Combined","","","${totals.totalRegistered}","${totals.totalPresent}","${totals.totalAbsent}","${totals.totalNotMarked}","${totals.overallTurnout}%"`
    );

    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `BSU2026_Attendance_Report_${dimension}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV report downloaded successfully");
  };

  // Print Report
  const handlePrint = () => {
    window.print();
  };

  const dimensionTabs: Array<{ id: AttendanceReportDimension; label: string; icon: any }> = [
    { id: "COMPETITION", label: "Competition-wise", icon: FileSpreadsheet },
    { id: "INSTITUTION", label: "Institution-wise", icon: Building2 },
    { id: "DAY", label: "Day-wise", icon: Calendar },
    { id: "VENUE", label: "Venue-wise", icon: MapPin },
    { id: "CATEGORY", label: "Category-wise", icon: Tag },
    { id: "STUDENT", label: "Student-wise", icon: UserCheck },
    { id: "TEAM", label: "Team-wise", icon: Users },
    { id: "TEACHER", label: "Faculty-wise", icon: GraduationCap },
  ];

  return (
    <div className="space-y-6">
      {/* Printable Header (Visible during print only) */}
      <div className="hidden print:block p-4 border-b border-slate-300 mb-4">
        <h1 className="text-xl font-bold text-slate-900">భారతీయ సంస్కృతి ఉత్సవ్ - 2026</h1>
        <h2 className="text-sm font-semibold text-slate-700">Official Roll Call & Attendance Report: {dimension}</h2>
        <p className="text-xs text-slate-500 mt-1">
          Organizer: Akondi Simhachalam Services Trust • Generated on {new Date().toLocaleString()}
        </p>
      </div>

      {/* Top Header Card (Hidden on print) */}
      <div className="print:hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                <FileSpreadsheet className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Multi-Dimensional Attendance Reports</h1>
            </div>
            <p className="text-xs text-slate-500">
              Generate real calculated summaries across 8 dimensions with instant CSV export and print-ready layouts.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/attendance">
              <Button variant="outline" size="sm" className="text-xs">
                &larr; Attendance Home
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="text-xs text-slate-700 border-slate-300"
            >
              <Printer className="h-3.5 w-3.5 mr-1 text-slate-500" />
              Print Preview
            </Button>
            <Button
              size="sm"
              onClick={handleExportCSV}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5 mr-1" />
              Download CSV
            </Button>
          </div>
        </div>

        {/* Live Metrics Summary Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Headcount</span>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{totals.totalRegistered}</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase">Present</span>
            <p className="text-xl font-bold text-emerald-900 mt-0.5">{totals.totalPresent}</p>
          </div>
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200/80">
            <span className="text-[11px] font-semibold text-rose-700 uppercase">Absent</span>
            <p className="text-xl font-bold text-rose-900 mt-0.5">{totals.totalAbsent}</p>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200/80">
            <span className="text-[11px] font-semibold text-amber-700 uppercase">Not Marked</span>
            <p className="text-xl font-bold text-amber-900 mt-0.5">{totals.totalNotMarked}</p>
          </div>
          <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200/80">
            <span className="text-[11px] font-semibold text-indigo-700 uppercase">Overall Turnout</span>
            <p className="text-xl font-bold text-indigo-900 mt-0.5">{totals.overallTurnout}%</p>
          </div>
        </div>
      </div>

      {/* 8 Dimension Tabs (Hidden on print) */}
      <div className="print:hidden flex items-center gap-1 overflow-x-auto pb-1 border-b border-slate-200">
        {dimensionTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = dimension === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleDimensionChange(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-all shrink-0 border-b-2 ${
                isActive
                  ? "bg-amber-50 text-amber-900 border-amber-600 font-bold"
                  : "text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-50"
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${isActive ? "text-amber-600" : "text-slate-400"}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filter Options (Hidden on print) */}
      <Card className="print:hidden border-slate-200 shadow-sm">
        <CardContent className="p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Filter by Day</label>
              <select
                value={selectedDay}
                onChange={(e) => handleDayChange(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Event Days (1 - 3)</option>
                <option value="1">Day 1 (17 Dec 2026)</option>
                <option value="2">Day 2 (18 Dec 2026)</option>
                <option value="3">Day 3 (19 Dec 2026)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Filter by Competition</label>
              <select
                value={selectedComp}
                onChange={(e) => handleCompChange(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Competitions</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.competition_code}>
                    {c.competition_code} - {c.name_english}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Filter by Venue</label>
              <select
                value={selectedVenue}
                onChange={(e) => handleVenueChange(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Venues</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.venue_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="w-full text-xs text-slate-600 hover:text-slate-900 border-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                Reset Report Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Report Data Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden print:shadow-none print:border-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px] print:bg-slate-100">
                <th className="p-3">#</th>
                <th className="p-3">Entity / Dimension Item</th>
                {dimension !== "DAY" && <th className="p-3">Event Day</th>}
                <th className="p-3 text-right">Registered</th>
                <th className="p-3 text-right text-emerald-700">Present</th>
                <th className="p-3 text-right text-rose-700">Absent</th>
                <th className="p-3 text-right text-amber-700">Not Marked</th>
                <th className="p-3 text-center">Turnout Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 print:divide-slate-300">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <FileSpreadsheet className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-medium text-slate-600">No attendance data found for this dimension and filter.</p>
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr key={row.key || idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>

                    {/* Entity Name */}
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{row.name}</div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                        {row.code && (
                          <Badge variant="outline" className="font-mono text-[10px] bg-slate-50 text-slate-700">
                            {row.code}
                          </Badge>
                        )}
                        {row.secondary_info && <span>{row.secondary_info}</span>}
                      </div>
                    </td>

                    {/* Event Day */}
                    {dimension !== "DAY" && (
                      <td className="p-3 text-slate-600 whitespace-nowrap">
                        {row.event_day || "—"}
                      </td>
                    )}

                    {/* Counts */}
                    <td className="p-3 text-right font-semibold text-slate-900">
                      {row.total_registered}
                    </td>
                    <td className="p-3 text-right font-semibold text-emerald-700">
                      {row.present_count}
                    </td>
                    <td className="p-3 text-right font-semibold text-rose-700">
                      {row.absent_count}
                    </td>
                    <td className="p-3 text-right font-semibold text-amber-700">
                      {row.not_marked_count}
                    </td>

                    {/* Turnout Progress */}
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden shrink-0 print:hidden">
                          <div
                            className={`h-full rounded-full ${
                              row.turnout_rate >= 75
                                ? "bg-emerald-600"
                                : row.turnout_rate >= 50
                                ? "bg-amber-500"
                                : "bg-rose-500"
                            }`}
                            style={{ width: `${row.turnout_rate}%` }}
                          />
                        </div>
                        <span className="font-bold text-slate-900 text-xs">{row.turnout_rate}%</span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            {/* Total Row */}
            {rows.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100/80 border-t-2 border-slate-300 font-bold text-slate-900">
                  <td className="p-3" colSpan={dimension !== "DAY" ? 3 : 2}>
                    TOTALS (All Items Combined)
                  </td>
                  <td className="p-3 text-right">{totals.totalRegistered}</td>
                  <td className="p-3 text-right text-emerald-800">{totals.totalPresent}</td>
                  <td className="p-3 text-right text-rose-800">{totals.totalAbsent}</td>
                  <td className="p-3 text-right text-amber-800">{totals.totalNotMarked}</td>
                  <td className="p-3 text-center text-amber-900">{totals.overallTurnout}%</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Card>
    </div>
  );
}
