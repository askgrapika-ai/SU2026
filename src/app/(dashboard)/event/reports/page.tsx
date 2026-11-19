"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  BarChart3,
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Printer,
  Download,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  FileText,
  Layers,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { ScheduleReportsSummary } from "@/types/schedule";
import { getScheduleReportsAction } from "@/lib/schedules/actions";
import { toast } from "@/lib/toast";

export default function ScheduleReportsPage() {
  const [reports, setReports] = useState<ScheduleReportsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    startTransition(async () => {
      const res = await getScheduleReportsAction();
      if (res.success && res.reports) {
        setReports(res.reports);
      } else {
        toast.error("Failed to load schedule reports.");
      }
      setIsLoading(false);
    });
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    if (!reports) return;

    const headers = ["Metric", "Value", "Notes"];
    const rows = [
      ["Total Scheduled Sessions", reports.total_scheduled_sessions, "Active non-cancelled"],
      ["Day 1 Sessions (17 Dec)", reports.day1_sessions_count, "Spiritual & Vocal"],
      ["Day 2 Sessions (18 Dec)", reports.day2_sessions_count, "Dance & Folk"],
      ["Day 3 Sessions (19 Dec)", reports.day3_sessions_count, "Sanskrit & Youth Oratory"],
      ["Active Custom Venues", reports.active_venues_count, "Physical venues configured"],
      ["Unscheduled Competitions", reports.unscheduled_competitions_count, "Awaiting venue assignment"],
      ["Rescheduled Competitions", reports.rescheduled_schedules_count, "Preserved with audit logs"],
      ["Cancelled Schedules", reports.cancelled_schedules_count, "Freed venue slots"],
      ["Individual Format Schedules", reports.individual_schedules_count, "Solo categories"],
      ["Group / Team Schedules", reports.group_schedules_count, "Team entries"],
      ["Total Participants Allocated", reports.total_participants_allocated, "Tokens issued"],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BSU2026_Schedule_Analytics_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Schedule analytics exported to CSV.");
  };

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8E4] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#426C5B] mb-1">
            <span className="inline-block w-2 h-2 rounded-full bg-[#426C5B]"></span>
            Phase 8 • Event Schedule Analytics & Reports
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2923]">
            Event Schedule Reports
          </h1>
          <p className="text-sm text-[#52635B] mt-0.5">
            సమగ్ర నివేదికలు — Venue utilization, day-wise distribution, participant allocations, and scheduling analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E2E8E4] rounded-xl text-xs font-medium text-[#1F2923] hover:bg-[#F0F4F2] transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-[#52635B]" />
            Print Report (PDF)
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#426C5B] text-white rounded-xl text-xs font-semibold shadow hover:bg-[#35584A] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center bg-white rounded-xl border border-[#E2E8E4]">
          <Clock className="w-8 h-8 animate-spin text-[#426C5B] mx-auto mb-2" />
          <p className="text-sm font-medium text-[#1F2923]">Aggregating schedule metrics across venues...</p>
        </div>
      ) : !reports ? (
        <div className="py-16 text-center bg-white rounded-xl border border-[#E2E8E4]">
          <p className="text-sm text-[#52635B]">No report data available.</p>
        </div>
      ) : (
        <>
          {/* 10 Core Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-xl border border-[#E2E8E4] shadow-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52635B]">
                1. Total Scheduled Sessions
              </span>
              <div className="text-2xl font-bold text-[#1F2923] mt-1">
                {reports.total_scheduled_sessions}
              </div>
              <span className="text-[11px] text-[#426C5B] font-medium">Active non-cancelled</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-[#E2E8E4] shadow-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52635B]">
                2. Active Custom Venues
              </span>
              <div className="text-2xl font-bold text-[#1F2923] mt-1">
                {reports.active_venues_count}
              </div>
              <span className="text-[11px] text-[#52635B]">Configured in Phase 7</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-[#E2E8E4] shadow-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52635B]">
                3. Total Allocated Tokens
              </span>
              <div className="text-2xl font-bold text-[#426C5B] mt-1">
                {reports.total_participants_allocated}
              </div>
              <span className="text-[11px] text-[#52635B]">Stage sequence (1..N)</span>
            </div>

            <div className="p-4 bg-white rounded-xl border border-[#E2E8E4] shadow-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52635B]">
                4. Unscheduled Contests
              </span>
              <div className="text-2xl font-bold text-amber-700 mt-1">
                {reports.unscheduled_competitions_count}
              </div>
              <span className="text-[11px] text-[#52635B]">Awaiting slot booking</span>
            </div>
          </div>

          {/* Day Distribution & Formats */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Day-Wise Breakdown */}
            <div className="bg-white rounded-xl border border-[#E2E8E4] p-5 space-y-4 shadow-xs">
              <h3 className="text-sm font-bold text-[#1F2923] flex items-center gap-2 border-b border-[#F0F4F2] pb-3">
                <CalendarDays className="w-4 h-4 text-[#426C5B]" />
                Scheduled Sessions by Festival Day
              </h3>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-[#FAFCFB] border border-[#E2E8E4]">
                  <div>
                    <span className="font-semibold text-xs text-[#1F2923]">Day 1 (17 Dec 2026)</span>
                    <span className="block text-[11px] text-[#52635B]">Thursday • భక్తి & ప్రాచీన సాహిత్యం</span>
                  </div>
                  <span className="text-base font-bold text-[#426C5B]">
                    {reports.day1_sessions_count} Sessions
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-[#FAFCFB] border border-[#E2E8E4]">
                  <div>
                    <span className="font-semibold text-xs text-[#1F2923]">Day 2 (18 Dec 2026)</span>
                    <span className="block text-[11px] text-[#52635B]">Friday • శాస్త్రీయ నృత్యం & జానపద కళలు</span>
                  </div>
                  <span className="text-base font-bold text-[#426C5B]">
                    {reports.day2_sessions_count} Sessions
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-[#FAFCFB] border border-[#E2E8E4]">
                  <div>
                    <span className="font-semibold text-xs text-[#1F2923]">Day 3 (19 Dec 2026)</span>
                    <span className="block text-[11px] text-[#52635B]">Saturday • సంస్కృతం & యువజన ప్రేరణ</span>
                  </div>
                  <span className="text-base font-bold text-[#426C5B]">
                    {reports.day3_sessions_count} Sessions
                  </span>
                </div>
              </div>
            </div>

            {/* Participation Formats & Historical Preservation */}
            <div className="bg-white rounded-xl border border-[#E2E8E4] p-5 space-y-4 shadow-xs">
              <h3 className="text-sm font-bold text-[#1F2923] flex items-center gap-2 border-b border-[#F0F4F2] pb-3">
                <Users className="w-4 h-4 text-[#426C5B]" />
                Participation Formats & Historical Integrity
              </h3>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-[#FAFCFB] border border-[#E2E8E4]">
                  <span className="font-semibold text-xs text-[#1F2923]">Individual Schedules</span>
                  <span className="text-base font-bold text-[#1F2923]">
                    {reports.individual_schedules_count}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-[#FAFCFB] border border-[#E2E8E4]">
                  <span className="font-semibold text-xs text-[#1F2923]">Group / Team Schedules</span>
                  <span className="text-base font-bold text-purple-700">
                    {reports.group_schedules_count}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-[#FAFCFB] border border-[#E2E8E4]">
                  <span className="font-semibold text-xs text-[#1F2923]">Rescheduled Sessions (Audit Preserved)</span>
                  <span className="text-base font-bold text-blue-700">
                    {reports.rescheduled_schedules_count}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-[#FAFCFB] border border-[#E2E8E4]">
                  <span className="font-semibold text-xs text-[#1F2923]">Cancelled Schedules</span>
                  <span className="text-base font-bold text-gray-500">
                    {reports.cancelled_schedules_count}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Venue Utilization Table */}
          <div className="bg-white rounded-xl border border-[#E2E8E4] overflow-hidden shadow-xs">
            <div className="p-4 border-b border-[#E2E8E4] bg-[#FAFCFB] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1F2923] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#426C5B]" />
                Venue Utilization & Stage Hours
              </h3>
              <span className="text-xs text-[#52635B]">Calculated across 3 festival days</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F0F4F2] text-[#1F2923] font-semibold border-b border-[#E2E8E4]">
                  <tr>
                    <th className="py-3 px-4">Venue Code</th>
                    <th className="py-3 px-4">Venue Name</th>
                    <th className="py-3 px-3">Total Sessions</th>
                    <th className="py-3 px-3">Total Operational Hours</th>
                    <th className="py-3 px-3">Utilization Bar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F2] text-[#1F2923]">
                  {reports.venue_utilization.map((vu) => (
                    <tr key={vu.venue_code} className="hover:bg-[#FAFCFB] transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-[#426C5B]">
                        {vu.venue_code}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#1F2923]">{vu.venue_name}</td>
                      <td className="py-3 px-3 font-semibold text-[#1F2923]">
                        {vu.sessions_count}
                      </td>
                      <td className="py-3 px-3 font-mono text-[#52635B]">{vu.total_hours} hrs</td>
                      <td className="py-3 px-3 w-48">
                        <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-[#426C5B] h-2 rounded-full"
                            style={{
                              width: `${Math.min(100, (vu.total_hours / 24) * 100)}%`,
                            }}
                          ></div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
