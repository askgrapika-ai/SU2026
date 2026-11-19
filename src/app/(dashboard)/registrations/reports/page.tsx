"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  BarChart3,
  Download,
  Printer,
  Calendar,
  Building2,
  Trophy,
  Users,
  User,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Zap,
} from "lucide-react";
import { RegistrationStats, Registration } from "@/types/registration";
import {
  getRegistrationReportsAction,
  getRegistrationsAction,
} from "@/lib/registrations/actions";

export default function RegistrationReportsPage() {
  const [stats, setStats] = useState<RegistrationStats | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportTab, setReportTab] = useState<"ALL" | "PRE" | "SPOT" | "INDIVIDUAL" | "GROUP" | "CANCELLED">("ALL");

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [statsData, regsData] = await Promise.all([
          getRegistrationReportsAction(),
          getRegistrationsAction({ pageSize: 100 }),
        ]);
        setStats(statsData);
        setRegistrations(regsData.data);
      } catch (err) {
        console.error("Error loading registration reports:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Filtered rows for sub-report table
  const filteredReportRows = React.useMemo(() => {
    if (reportTab === "PRE") {
      return registrations.filter((r) => r.registration_type === "PRE_REGISTRATION");
    }
    if (reportTab === "SPOT") {
      return registrations.filter((r) => r.registration_type === "SPOT_REGISTRATION");
    }
    if (reportTab === "INDIVIDUAL") {
      return registrations.filter((r) => r.participation_type === "INDIVIDUAL");
    }
    if (reportTab === "GROUP") {
      return registrations.filter((r) => r.participation_type === "GROUP");
    }
    if (reportTab === "CANCELLED") {
      return registrations.filter((r) => r.registration_status === "CANCELLED");
    }
    return registrations;
  }, [registrations, reportTab]);

  // Export CSV
  const handleExportCSV = () => {
    if (filteredReportRows.length === 0) return;
    const headers = [
      "Registration Code",
      "Type",
      "Format",
      "Participant / Team",
      "Competition",
      "Institution",
      "Category",
      "Event Day",
      "Status",
      "Registered At",
    ];
    const rows = filteredReportRows.map((r) => [
      `"${r.registration_code}"`,
      `"${r.registration_type}"`,
      `"${r.participation_type}"`,
      `"${(r.team ? r.team.team_name : r.students[0]?.student_name).replace(/"/g, '""')}"`,
      `"${r.competition_name_english.replace(/"/g, '""')}"`,
      `"${r.institution_name.replace(/"/g, '""')}"`,
      `"${r.category_name}"`,
      `"Day ${r.event_day}"`,
      `"${r.registration_status}"`,
      `"${new Date(r.registered_at).toLocaleString()}"`,
    ]);
    const csv = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", `Registration_Report_${reportTab}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Excel (.xlsx)
  const handleExportXLSX = () => {
    if (filteredReportRows.length === 0) return;
    const exportData = filteredReportRows.map((r) => ({
      "Registration ID": r.registration_code,
      "Type": r.registration_type,
      "Format": r.participation_type,
      "Participant / Team Name": r.team ? r.team.team_name : r.students[0]?.student_name,
      "Competition Name": r.competition_name_english,
      "Competition Telugu": r.competition_name_telugu,
      "Institution": r.institution_name,
      "Campus Branch": r.branch_name || "Main Campus",
      "Category": r.category_name,
      "Event Day": `Day ${r.event_day}`,
      "Status": r.registration_status,
      "Registered Date": new Date(r.registered_at).toLocaleDateString(),
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportData);
    XLSX.utils.book_append_sheet(wb, ws, "Registration Report");
    XLSX.writeFile(wb, `Registration_Analytics_${reportTab}_${Date.now()}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#829B91]/15 text-[#829B91] flex items-center justify-center font-bold">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Registration Reports & Demographic Analytics
            </h1>
            <p className="text-sm text-slate-500">
              Real-time audit metrics, competition distribution, institutional enrollment, and multi-format exports.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-2xs"
          >
            <Download className="h-3.5 w-3.5 text-[#829B91]" />
            Export CSV
          </button>
          <button
            onClick={handleExportXLSX}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-800 shadow-2xs"
          >
            <Download className="h-3.5 w-3.5" />
            Export Excel (.xlsx)
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#829B91] hover:bg-[#6e837b] text-white shadow-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </button>
        </div>
      </div>

      {loading || !stats ? (
        <div className="p-12 text-center text-slate-400">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-[#829B91]" />
          Calculating live registration metrics...
        </div>
      ) : (
        <>
          {/* 6 TOP KPI CARDS */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Total Registrations
              </span>
              <strong className="text-2xl font-black text-slate-900 block mt-1">
                {stats.totalRegistrations}
              </strong>
              <span className="text-[11px] text-slate-400">Across 14 competitions</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-teal-200 shadow-2xs">
              <span className="text-[11px] font-bold text-teal-700 uppercase tracking-wider block">
                Pre-Registrations
              </span>
              <strong className="text-2xl font-black text-teal-800 block mt-1">
                {stats.preRegistrations}
              </strong>
              <span className="text-[11px] text-teal-600">
                {stats.totalRegistrations > 0
                  ? Math.round((stats.preRegistrations / stats.totalRegistrations) * 100)
                  : 0}
                % of total
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-2xs">
              <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block">
                Spot Registrations
              </span>
              <strong className="text-2xl font-black text-amber-800 block mt-1">
                {stats.spotRegistrations}
              </strong>
              <span className="text-[11px] text-amber-600">Event-day counters</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-indigo-200 shadow-2xs">
              <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider block">
                Individual Entries
              </span>
              <strong className="text-2xl font-black text-indigo-800 block mt-1">
                {stats.individualRegistrations}
              </strong>
              <span className="text-[11px] text-indigo-600">Solo events</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-purple-200 shadow-2xs">
              <span className="text-[11px] font-bold text-purple-700 uppercase tracking-wider block">
                Group Squads
              </span>
              <strong className="text-2xl font-black text-purple-800 block mt-1">
                {stats.groupRegistrations}
              </strong>
              <span className="text-[11px] text-purple-600">Team competitions</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-2xs">
              <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">
                Active / Confirmed
              </span>
              <strong className="text-2xl font-black text-emerald-800 block mt-1">
                {stats.confirmedRegistrations}
              </strong>
              <span className="text-[11px] text-emerald-600">
                {stats.cancelledRegistrations} cancelled
              </span>
            </div>
          </div>

          {/* VISUAL CHARTS & DEMOGRAPHICS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Registrations by Competition */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm border-b pb-2">
                <Trophy className="h-4 w-4 text-[#829B91]" />
                Registrations by Competition (14 Events)
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {stats.byCompetition.map((c) => (
                  <div key={c.competitionCode} className="text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-800">
                        {c.competitionCode}: {c.nameEnglish}
                      </span>
                      <span className="font-mono font-bold text-slate-700">
                        {c.count} (Day {c.eventDay})
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#829B91] rounded-full transition-all duration-500"
                        style={{
                          width: `${
                            stats.confirmedRegistrations > 0
                              ? Math.max((c.count / stats.confirmedRegistrations) * 100, 3)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Registrations by Institution */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm border-b pb-2">
                <Building2 className="h-4 w-4 text-[#829B91]" />
                Top Institutions Enrollment
              </div>
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {stats.byInstitution.map((inst) => (
                  <div key={inst.institutionName} className="text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-800 truncate max-w-[70%]">
                        {inst.institutionName}
                      </span>
                      <span className="font-mono font-bold text-teal-800">{inst.count} Regs</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-600 rounded-full transition-all duration-500"
                        style={{
                          width: `${
                            stats.confirmedRegistrations > 0
                              ? Math.max((inst.count / stats.confirmedRegistrations) * 100, 4)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Registrations by Category */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm border-b pb-2">
                <Users className="h-4 w-4 text-indigo-600" />
                Registrations by Student Category
              </div>
              <div className="grid grid-cols-1 gap-2">
                {stats.byCategory.map((cat) => (
                  <div key={cat.categoryName} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl text-xs">
                    <div>
                      <strong className="text-slate-900">{cat.categoryName}</strong>
                    </div>
                    <span className="font-mono font-bold text-indigo-800 text-sm">
                      {cat.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Registrations by Event Day */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm border-b pb-2">
                <Calendar className="h-4 w-4 text-amber-600" />
                Day-wise Event Schedule Load
              </div>
              <div className="grid grid-cols-3 gap-3">
                {stats.byDay.map((d) => (
                  <div key={d.dayNumber} className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 text-center">
                    <span className="text-xs font-bold text-amber-800 block">Day {d.dayNumber}</span>
                    <strong className="text-2xl font-black text-amber-900 block my-1">
                      {d.count}
                    </strong>
                    <span className="text-[10px] text-amber-700 font-medium">
                      {d.dayNumber === 1 ? "17 Dec" : d.dayNumber === 2 ? "18 Dec" : "19 Dec"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* TABBED SUB-REPORT TABLE */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setReportTab("ALL")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    reportTab === "ALL"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  All Sub-Reports ({registrations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReportTab("PRE")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    reportTab === "PRE"
                      ? "bg-[#829B91] text-white"
                      : "bg-teal-50 text-teal-800 hover:bg-teal-100"
                  }`}
                >
                  Pre-Registrations ({stats.preRegistrations})
                </button>
                <button
                  type="button"
                  onClick={() => setReportTab("SPOT")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    reportTab === "SPOT"
                      ? "bg-amber-600 text-white"
                      : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                  }`}
                >
                  Spot Registrations ({stats.spotRegistrations})
                </button>
                <button
                  type="button"
                  onClick={() => setReportTab("INDIVIDUAL")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    reportTab === "INDIVIDUAL"
                      ? "bg-indigo-600 text-white"
                      : "bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
                  }`}
                >
                  Individual ({stats.individualRegistrations})
                </button>
                <button
                  type="button"
                  onClick={() => setReportTab("GROUP")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    reportTab === "GROUP"
                      ? "bg-purple-600 text-white"
                      : "bg-purple-50 text-purple-800 hover:bg-purple-100"
                  }`}
                >
                  Group / Teams ({stats.groupRegistrations})
                </button>
                <button
                  type="button"
                  onClick={() => setReportTab("CANCELLED")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    reportTab === "CANCELLED"
                      ? "bg-rose-600 text-white"
                      : "bg-rose-50 text-rose-800 hover:bg-rose-100"
                  }`}
                >
                  Cancelled ({stats.cancelledRegistrations})
                </button>
              </div>

              <span className="text-xs text-slate-500 font-semibold">
                Showing {filteredReportRows.length} Records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600 uppercase border-b">
                  <tr>
                    <th className="py-2.5 px-3">Registration ID</th>
                    <th className="py-2.5 px-3">Participant / Team</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Competition</th>
                    <th className="py-2.5 px-3">Institution</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Event Day</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReportRows.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#829B91]">
                        <Link href={`/registrations/${r.id}`} className="hover:underline">
                          {r.registration_code}
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {r.team ? r.team.team_name : r.students[0]?.student_name}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-mono text-[10px]">
                          {r.registration_type === "SPOT_REGISTRATION" ? "SPOT" : "PRE"} • {r.participation_type}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800">
                        {r.competition_name_english}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 truncate max-w-xs">
                        {r.institution_name}
                      </td>
                      <td className="py-2.5 px-3">{r.category_name}</td>
                      <td className="py-2.5 px-3 font-bold text-amber-800">Day {r.event_day}</td>
                      <td className="py-2.5 px-3">
                        {r.registration_status === "CONFIRMED" ? (
                          <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800">
                            Confirmed
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full font-bold bg-rose-100 text-rose-800">
                            Cancelled
                          </span>
                        )}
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
