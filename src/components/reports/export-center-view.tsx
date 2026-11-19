"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  Download,
  FileSpreadsheet,
  Printer,
  FileText,
  Users,
  Building2,
  Award,
  Calendar,
  Tag,
  GraduationCap,
  UserCheck,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExportDatasetType, ExportFormatType } from "@/types/reports";
import { exportDatasetAction } from "@/lib/reports/actions";
import { toast } from "@/lib/toast";

interface DatasetCardConfig {
  id: ExportDatasetType;
  title: string;
  category: string;
  description: string;
  icon: any;
  recordsEstimate: string;
  badgeColor: string;
}

export function ExportCenterView() {
  const [isExporting, setIsExporting] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [isPending, startTransition] = useTransition();

  const datasets: DatasetCardConfig[] = [
    {
      id: "ALL_STUDENTS",
      title: "All Students Master Directory",
      category: "STUDENTS",
      description: "Full directory of enrolled students with permanent IDs (STU-2026-XXXXX), institutions, categories, and competition count.",
      icon: Users,
      recordsEstimate: "All Registered Students",
      badgeColor: "bg-blue-100 text-blue-800",
    },
    {
      id: "ALL_INSTITUTIONS",
      title: "All Institutions Summary",
      category: "INSTITUTIONS",
      description: "Schools and colleges directory with branch breakdown, enrolled pupils, registrations, and attendance turnout.",
      icon: Building2,
      recordsEstimate: "All Schools & Colleges",
      badgeColor: "bg-emerald-100 text-emerald-800",
    },
    {
      id: "ALL_REGISTRATIONS",
      title: "Complete Registrations Master",
      category: "REGISTRATIONS",
      description: "All registration entries with individual vs troupe tags, pre vs spot channels, competition links, and performer headcounts.",
      icon: FileSpreadsheet,
      recordsEstimate: "All Confirmed Entries",
      badgeColor: "bg-purple-100 text-purple-800",
    },
    {
      id: "COMPETITION_REGISTRATIONS",
      title: "Competition-Wise Participation",
      category: "COMPETITIONS",
      description: "Per-contest breakdown across all 14 official competitions, unique students, institutions, and cutoff status.",
      icon: Award,
      recordsEstimate: "14 Competitions",
      badgeColor: "bg-indigo-100 text-indigo-800",
    },
    {
      id: "DAY_WISE_REGISTRATIONS",
      title: "Day-Wise Festival Analytics",
      category: "OPERATIONS",
      description: "Comparative operational summaries across Day 1 (Dec 17), Day 2 (Dec 18), and Day 3 (Dec 19).",
      icon: Calendar,
      recordsEstimate: "3 Festival Days",
      badgeColor: "bg-teal-100 text-teal-800",
    },
    {
      id: "CATEGORY_REGISTRATIONS",
      title: "Category-Wise Age Cohorts",
      category: "STUDENTS",
      description: "Participation breakdown across Sub-Juniors (CAT-01), Juniors-1 (CAT-02), Juniors-2 (CAT-03), Seniors (CAT-04), Super Seniors (CAT-05).",
      icon: Tag,
      recordsEstimate: "5 Official Categories",
      badgeColor: "bg-amber-100 text-amber-800",
    },
    {
      id: "TEAM_REGISTRATIONS",
      title: "Group Troupes & Choral Ensembles",
      category: "REGISTRATIONS",
      description: "Troupe ledger with team codes (TEAM-2026-XXXXX), team leaders, full squad sizes, and troupe attendance summaries.",
      icon: Users,
      recordsEstimate: "All Group Troupes",
      badgeColor: "bg-rose-100 text-rose-800",
    },
    {
      id: "TEACHER_ASSIGNMENTS",
      title: "Teacher Coordinators & Duty Rosters",
      category: "FACULTY",
      description: "Faculty master with designations, institutions, duty roles (Stage Manager, Judge Coordinator), and active duty attendance.",
      icon: GraduationCap,
      recordsEstimate: "All Faculty Assignments",
      badgeColor: "bg-purple-100 text-purple-800",
    },
    {
      id: "ATTENDANCE_REPORTS",
      title: "Official Roll Call Attendance",
      category: "ATTENDANCE",
      description: "Detailed roll-call presence ledger with check-in timestamps, present/absent counts, and turn-out percentages.",
      icon: UserCheck,
      recordsEstimate: "Full Roll-Call Ledger",
      badgeColor: "bg-emerald-100 text-emerald-800",
    },
    {
      id: "VENUE_REPORTS",
      title: "Venue Utilization & Footfall",
      category: "OPERATIONS",
      description: "Stage-by-stage session load for Sri Krishna Auditorium and Sharada Devi Seminar Hall.",
      icon: MapPin,
      recordsEstimate: "All Active Venues",
      badgeColor: "bg-teal-100 text-teal-800",
    },
    {
      id: "SCHEDULE_REPORTS",
      title: "Schedule Master Timetable",
      category: "OPERATIONS",
      description: "Timetable matrix of all scheduled sessions, buffer intervals, reporting times, and stage manager notes.",
      icon: Clock,
      recordsEstimate: "All Scheduled Sessions",
      badgeColor: "bg-blue-100 text-blue-800",
    },
    {
      id: "CUTOFF_HISTORY",
      title: "Registration Cutoff History & Overrides",
      category: "REGISTRATIONS",
      description: "Audit trail of T-10m cutoff deadlines, administrative extensions, reopenings, manual early closures, and reasons.",
      icon: Clock,
      recordsEstimate: "Cutoff Audit Ledger",
      badgeColor: "bg-amber-100 text-amber-800",
    },
  ];

  const filteredDatasets =
    selectedCategory === "ALL"
      ? datasets
      : datasets.filter((d) => d.category === selectedCategory);

  const handleExport = async (datasetType: ExportDatasetType, format: ExportFormatType) => {
    setIsExporting(`${datasetType}_${format}`);
    try {
      const res = await exportDatasetAction(datasetType, format);
      if (!res.success) {
        toast.error(res.error || "Failed to generate export");
        return;
      }

      if (format === "CSV" && res.csvContent) {
        const blob = new Blob([res.csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = res.filename || "export.csv";
        link.click();
        toast.success(`Downloaded ${res.filename}`);
      } else if (format === "XLSX" && res.headers && res.rows) {
        // Construct real Excel workbook using xlsx library
        const wsData = [
          [res.title || "Bharatiya Samskruti Utsav 2026 — Official Report"],
          [`Generated on ${new Date().toLocaleString()} (IST) • Akondi Simhachalam Services Trust`],
          [], // blank row
          res.headers,
          ...res.rows,
        ];
        const ws = XLSX.utils.aoa_to_sheet(wsData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, res.sheetName || "Report");
        XLSX.writeFile(wb, res.filename || "export.xlsx");
        toast.success(`Downloaded ${res.filename}`);
      }
    } catch {
      toast.error("Export generation error");
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <Download className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">Centralized Export & Download Center</h1>
            </div>
            <p className="text-xs text-slate-500">
              Generate and download production-ready Excel (.xlsx) workbooks, CSV datasets, and print previews across 12 distinct event dimensions.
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
              Print Catalog
            </Button>
          </div>
        </div>

        {/* Security & Verification Banner */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-600">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>
            All exported files include official Trust metadata, IST timestamping, and automatic contact number masking for unauthorized roles.
          </span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {["ALL", "STUDENTS", "INSTITUTIONS", "REGISTRATIONS", "COMPETITIONS", "OPERATIONS", "ATTENDANCE", "FACULTY"].map(
          (cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                selectedCategory === cat
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {cat === "ALL" ? "All 12 Datasets" : cat}
            </button>
          )
        )}
      </div>

      {/* 12 Datasets Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDatasets.map((ds) => {
          const Icon = ds.icon;
          const isXLSXLoading = isExporting === `${ds.id}_XLSX`;
          const isCSVLoading = isExporting === `${ds.id}_CSV`;

          return (
            <Card key={ds.id} className="border-slate-200 shadow-sm hover:border-emerald-300 transition-colors flex flex-col justify-between">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <div className="h-9 w-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center font-bold">
                    <Icon className="h-4 w-4 text-slate-700" />
                  </div>
                  <Badge className={`text-[10px] font-semibold ${ds.badgeColor}`}>
                    {ds.recordsEstimate}
                  </Badge>
                </div>
                <CardTitle className="text-sm font-bold text-slate-900 mt-2">
                  {ds.title}
                </CardTitle>
                <CardDescription className="text-xs text-slate-500 line-clamp-2">
                  {ds.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="p-4 pt-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Download
                </span>

                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isCSVLoading || isXLSXLoading}
                    onClick={() => handleExport(ds.id, "CSV")}
                    className="h-7 px-2.5 text-xs text-slate-700 border-slate-300 hover:bg-white"
                  >
                    <Download className={`h-3 w-3 mr-1 ${isCSVLoading ? "animate-spin" : ""}`} />
                    CSV
                  </Button>

                  <Button
                    size="sm"
                    disabled={isCSVLoading || isXLSXLoading}
                    onClick={() => handleExport(ds.id, "XLSX")}
                    className="h-7 px-2.5 text-xs bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                  >
                    <FileSpreadsheet className={`h-3 w-3 mr-1 ${isXLSXLoading ? "animate-spin" : ""}`} />
                    Excel (.xlsx)
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
