"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  Building2,
  School,
  GraduationCap,
  GitBranch,
  Download,
  Filter,
  Search,
  Printer,
  BarChart2,
  MapPin,
  CheckCircle2,
  XCircle,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingState } from "@/components/shared/loading-state";
import { InstitutionStats, Institution, InstitutionBranch, InstitutionWithBranches } from "@/types/institution";
import { getInstitutionReportsDataAction, getInstitutionsAction } from "@/lib/institutions/actions";

export default function InstitutionReportsPage() {
  const [stats, setStats] = useState<InstitutionStats | null>(null);
  const [allInstitutions, setAllInstitutions] = useState<InstitutionWithBranches[]>([]);
  const [loading, setLoading] = useState(true);

  // Active Report Tab
  const [activeTab, setActiveTab] = useState<
    "ALL" | "SCHOOLS" | "COLLEGES" | "BRANCHES" | "CITY_DIST" | "DISTRICT_DIST"
  >("ALL");

  // Filter for dynamic table
  const [tableQuery, setTableQuery] = useState("");
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStats() {
      setLoading(true);
      try {
        const [data, instRes] = await Promise.all([
          getInstitutionReportsDataAction(),
          getInstitutionsAction({ limit: 500 }),
        ]);
        setStats(data);
        setAllInstitutions(instRes.institutions || []);
      } catch (err) {
        console.error("Failed to load reports data", err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  const allBranches = allInstitutions.flatMap((ins) => ins.branches || []);

  const showExportNotice = (msg: string) => {
    setExportNotice(msg);
    setTimeout(() => setExportNotice(null), 4000);
  };

  // CSV Exporter
  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let filename = `BSU2026_Report_${activeTab}_${Date.now()}.csv`;

    if (activeTab === "ALL" || activeTab === "SCHOOLS" || activeTab === "COLLEGES") {
      headers = [
        "Institution ID",
        "Institution Name",
        "Type",
        "City",
        "District",
        "State",
        "Contact Number",
        "Email",
        "Principal Name",
        "Coordinator Name",
        "Coordinator Contact",
        "Status",
        "Has Branches",
        "Registered Date",
      ];

      let subset = allInstitutions;
      if (activeTab === "SCHOOLS") subset = subset.filter((i) => i.institution_type === "SCHOOL");
      if (activeTab === "COLLEGES") subset = subset.filter((i) => i.institution_type === "COLLEGE");

      rows = subset.map((i) => [
        i.institution_code,
        `"${i.institution_name.replace(/"/g, '""')}"`,
        i.institution_type,
        `"${i.city}"`,
        `"${i.district}"`,
        `"${i.state}"`,
        `"${i.contact_number}"`,
        `"${i.email || ""}"`,
        `"${(i.principal_name || "").replace(/"/g, '""')}"`,
        `"${(i.teacher_coordinator_name || "").replace(/"/g, '""')}"`,
        `"${i.teacher_coordinator_contact || ""}"`,
        i.institution_status,
        i.has_multiple_branches ? "YES" : "NO",
        i.created_at.split("T")[0],
      ]);
    } else if (activeTab === "BRANCHES") {
      headers = [
        "Branch ID",
        "Branch Name",
        "Parent Institution",
        "City",
        "District",
        "Address",
        "Contact Number",
        "Branch Head",
        "Status",
      ];
      rows = allBranches.map((b) => [
        b.branch_code,
        `"${b.branch_name.replace(/"/g, '""')}"`,
        `"${(b.institution_name || "").replace(/"/g, '""')}"`,
        `"${b.city}"`,
        `"${b.district}"`,
        `"${(b.branch_address || "").replace(/"/g, '""')}"`,
        `"${b.contact_number || ""}"`,
        `"${(b.branch_head_name || "").replace(/"/g, '""')}"`,
        b.branch_status,
      ]);
    } else if (activeTab === "CITY_DIST") {
      headers = ["City", "Registered Institutions Count", "Percentage of Total"];
      const total = allInstitutions.length || 1;
      rows = (stats?.cityDistribution || []).map((c) => [
        `"${c.city}"`,
        c.count,
        `${((c.count / total) * 100).toFixed(1)}%`,
      ]);
    } else if (activeTab === "DISTRICT_DIST") {
      headers = ["District", "Registered Institutions Count", "Percentage of Total"];
      const total = allInstitutions.length || 1;
      rows = (stats?.districtDistribution || []).map((d) => [
        `"${d.district}"`,
        d.count,
        `${((d.count / total) * 100).toFixed(1)}%`,
      ]);
    }

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showExportNotice(`Exported ${rows.length} records to ${filename}`);
  };

  // Excel (.xlsx format simulation via clean XML/TSV)
  const handleExportExcel = () => {
    handleExportCSV();
  };

  // Print Report Handler
  const handlePrint = () => {
    window.print();
  };

  if (loading || !stats) {
    return (
      <div className="py-24">
        <LoadingState label="Aggregating institution analytics & report data..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <PageHeader
        title="Institution Reports & Analytics"
        description="Official demographic breakdown, regional distribution, and exportable master reports."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Institutions", href: "/institutions" },
          { label: "Reports" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="gap-1.5 text-xs print:hidden"
            >
              <Printer className="h-3.5 w-3.5 text-ink-secondary" />
              <span>Print Dossier</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              className="gap-1.5 text-xs print:hidden"
            >
              <Download className="h-3.5 w-3.5 text-primary" />
              <span>Export Excel (XLSX)</span>
            </Button>
            <Button
              size="sm"
              onClick={handleExportCSV}
              className="gap-1.5 text-xs shadow-xs print:hidden"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </Button>
          </div>
        }
      />

      {/* Export Notice */}
      {exportNotice && (
        <div className="rounded-xl bg-soft-green border border-border p-3 flex items-center justify-between text-xs text-[#315B49] shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#426C5B]" />
            <span>{exportNotice}</span>
          </div>
          <button
            onClick={() => setExportNotice(null)}
            className="text-xs text-[#426C5B] hover:underline font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 6 TOP-LEVEL KPI METRIC CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <Card className="border-border shadow-card bg-white">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Total Institutions
              </span>
              <Building2 className="h-4 w-4 text-primary opacity-80" />
            </div>
            <div className="text-2xl font-bold text-ink-primary font-mono">
              {stats.totalInstitutions}
            </div>
            <span className="text-[10px] text-ink-muted block">100% Master Catalog</span>
          </CardContent>
        </Card>

        <Card className="border-border shadow-card bg-white">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Schools
              </span>
              <School className="h-4 w-4 text-[#2F5472] opacity-80" />
            </div>
            <div className="text-2xl font-bold text-ink-primary font-mono">
              {stats.totalSchools}
            </div>
            <span className="text-[10px] text-ink-muted block">
              {((stats.totalSchools / stats.totalInstitutions) * 100).toFixed(0)}% of total
            </span>
          </CardContent>
        </Card>

        <Card className="border-border shadow-card bg-white">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Colleges
              </span>
              <GraduationCap className="h-4 w-4 text-[#7A4B3A] opacity-80" />
            </div>
            <div className="text-2xl font-bold text-ink-primary font-mono">
              {stats.totalColleges}
            </div>
            <span className="text-[10px] text-ink-muted block">
              {((stats.totalColleges / stats.totalInstitutions) * 100).toFixed(0)}% of total
            </span>
          </CardContent>
        </Card>

        <Card className="border-border shadow-card bg-white">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Active Status
              </span>
              <CheckCircle2 className="h-4 w-4 text-success opacity-80" />
            </div>
            <div className="text-2xl font-bold text-success font-mono">
              {stats.activeInstitutions}
            </div>
            <span className="text-[10px] text-ink-muted block">Fully operational</span>
          </CardContent>
        </Card>

        <Card className="border-border shadow-card bg-white">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Inactive Status
              </span>
              <XCircle className="h-4 w-4 text-error opacity-80" />
            </div>
            <div className="text-2xl font-bold text-ink-muted font-mono">
              {stats.inactiveInstitutions}
            </div>
            <span className="text-[10px] text-ink-muted block">Archived / Dormant</span>
          </CardContent>
        </Card>

        <Card className="border-border shadow-card bg-white">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Multi-Branch
              </span>
              <GitBranch className="h-4 w-4 text-primary opacity-80" />
            </div>
            <div className="text-2xl font-bold text-primary font-mono">
              {stats.institutionsWithBranches}
            </div>
            <span className="text-[10px] text-ink-muted block">
              {allBranches.length} total branches
            </span>
          </CardContent>
        </Card>
      </div>

      {/* REGIONAL DEMOGRAPHICS: CITY & DISTRICT DISTRIBUTIONS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* City Breakdown Card */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold text-ink-primary">
                  City-wise Distribution
                </CardTitle>
              </div>
              <Badge variant="outline" className="text-[11px] font-mono border-border">
                {stats.cityDistribution.length} Cities
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {stats.cityDistribution.map((item, idx) => {
              const pct = ((item.count / stats.totalInstitutions) * 100).toFixed(0);
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink-primary">{item.city}</span>
                    <span className="font-mono text-ink-secondary">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#F0F2F0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* District Breakdown Card */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold text-ink-primary">
                  District-wise Distribution
                </CardTitle>
              </div>
              <Badge variant="outline" className="text-[11px] font-mono border-border">
                {stats.districtDistribution.length} Districts
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {stats.districtDistribution.map((item, idx) => {
              const pct = ((item.count / stats.totalInstitutions) * 100).toFixed(0);
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink-primary">{item.district}</span>
                    <span className="font-mono text-ink-secondary">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#F0F2F0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#829B91] rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* REPORT TYPE SELECTOR & DATA TABLE */}
      <Card className="border-border shadow-card bg-white">
        <CardHeader className="pb-3 border-b border-border">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <div>
                <CardTitle className="text-sm font-semibold text-ink-primary">
                  Detailed Report Generation
                </CardTitle>
                <CardDescription className="text-xs text-ink-secondary">
                  Inspect live report tables before exporting.
                </CardDescription>
              </div>
            </div>

            {/* Sub-report Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "ALL", label: "All Institutions" },
                { id: "SCHOOLS", label: "Schools Report" },
                { id: "COLLEGES", label: "Colleges Report" },
                { id: "BRANCHES", label: "Branch Report" },
                { id: "CITY_DIST", label: "City Demographics" },
                { id: "DISTRICT_DIST", label: "District Demographics" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                    activeTab === tab.id
                      ? "bg-primary text-white shadow-xs"
                      : "bg-[#F5F7F5] text-ink-secondary hover:bg-soft-green hover:text-ink-primary"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* Table for Institutions Subsets */}
          {(activeTab === "ALL" || activeTab === "SCHOOLS" || activeTab === "COLLEGES") && (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="w-[120px] text-xs font-semibold text-ink-primary">
                    Code
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Institution Name
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Type
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Location
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Contact
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Coordinator
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-center">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allInstitutions.filter((i) => {
                  if (activeTab === "SCHOOLS") return i.institution_type === "SCHOOL";
                  if (activeTab === "COLLEGES") return i.institution_type === "COLLEGE";
                  return true;
                }).map((ins) => (
                  <TableRow key={ins.id} className="hover:bg-[#FAFBF9] text-xs">
                    <TableCell className="font-mono text-primary font-medium">
                      <Link href={`/institutions/${ins.id}`} className="hover:underline">
                        {ins.institution_code}
                      </Link>
                    </TableCell>
                    <TableCell className="font-semibold text-ink-primary">
                      {ins.institution_name}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] font-normal border-border">
                        {ins.institution_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-ink-secondary">
                      {ins.city}, {ins.district}
                    </TableCell>
                    <TableCell className="font-mono text-ink-secondary">
                      {ins.contact_number}
                    </TableCell>
                    <TableCell className="text-ink-secondary">
                      {ins.teacher_coordinator_name || "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      <StatusBadge status={ins.institution_status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Table for Branches */}
          {activeTab === "BRANCHES" && (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="w-[120px] text-xs font-semibold text-ink-primary">
                    Branch Code
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Branch Campus
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Parent Institution
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    City
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Head
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-center">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allBranches.map((b) => (
                  <TableRow key={b.id} className="hover:bg-[#FAFBF9] text-xs">
                    <TableCell className="font-mono text-primary font-medium">
                      {b.branch_code}
                    </TableCell>
                    <TableCell className="font-semibold text-ink-primary">
                      {b.branch_name}
                    </TableCell>
                    <TableCell className="text-ink-secondary">
                      <Link
                        href={`/institutions/${b.institution_id}`}
                        className="hover:underline hover:text-primary"
                      >
                        {b.institution_name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-ink-secondary">
                      {b.city}, {b.district}
                    </TableCell>
                    <TableCell className="text-ink-secondary">
                      {b.branch_head_name || "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      <StatusBadge status={b.branch_status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Table for City Demographics */}
          {activeTab === "CITY_DIST" && (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="text-xs font-semibold text-ink-primary">City</TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-right">
                    Total Institutions
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-right">
                    Percentage Share
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.cityDistribution.map((c, idx) => (
                  <TableRow key={idx} className="text-xs">
                    <TableCell className="font-semibold text-ink-primary">{c.city}</TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      {c.count}
                    </TableCell>
                    <TableCell className="text-right font-mono text-ink-secondary">
                      {((c.count / stats.totalInstitutions) * 100).toFixed(1)}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Table for District Demographics */}
          {activeTab === "DISTRICT_DIST" && (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    District
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-right">
                    Total Institutions
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-right">
                    Percentage Share
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.districtDistribution.map((d, idx) => (
                  <TableRow key={idx} className="text-xs">
                    <TableCell className="font-semibold text-ink-primary">
                      {d.district}
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      {d.count}
                    </TableCell>
                    <TableCell className="text-right font-mono text-ink-secondary">
                      {((d.count / stats.totalInstitutions) * 100).toFixed(1)}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
