"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  Users,
  School,
  GraduationCap,
  Download,
  Printer,
  BarChart2,
  Tag,
  Building2,
  CheckCircle2,
  XCircle,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingState } from "@/components/shared/loading-state";
import { StudentStats, Student } from "@/types/student";
import { getStudentReportsDataAction, getStudentsAction } from "@/lib/students/actions";

export default function StudentReportsPage() {
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  // Active Report Tab
  const [activeTab, setActiveTab] = useState<
    "ALL" | "CATEGORY" | "CLASS" | "INSTITUTION" | "SCHOOL_VS_COLLEGE"
  >("ALL");

  const [exportNotice, setExportNotice] = useState<string | null>(null);

  useEffect(() => {
    async function loadStats() {
      setLoading(true);
      try {
        const [data, stuRes] = await Promise.all([
          getStudentReportsDataAction(),
          getStudentsAction({ limit: 5000 }),
        ]);
        setStats(data);
        setAllStudents(stuRes.students || []);
      } catch (err) {
        console.error("Failed to load student reports", err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  const showNotice = (msg: string) => {
    setExportNotice(msg);
    setTimeout(() => setExportNotice(null), 4000);
  };

  // CSV Exporter
  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    const filename = `BSU2026_Student_Report_${activeTab}_${Date.now()}.csv`;

    if (activeTab === "ALL" || activeTab === "SCHOOL_VS_COLLEGE") {
      headers = [
        "Student ID",
        "Student Name",
        "Institution Name",
        "Institution Code",
        "Type",
        "Branch",
        "Class",
        "Section",
        "Category Code",
        "Category Name",
        "Parent Phone",
        "Parent Name",
        "Institution Contact",
        "Status",
        "Enrolled Date",
      ];
      rows = allStudents.map((s) => [
        s.student_code,
        `"${s.student_name.replace(/"/g, '""')}"`,
        `"${s.institution_name.replace(/"/g, '""')}"`,
        s.institution_code,
        s.institution_type,
        `"${(s.branch_name || "Standalone").replace(/"/g, '""')}"`,
        `"${s.class_name}"`,
        `"${s.section || ""}"`,
        s.category_code,
        `"${s.category_name}"`,
        `"${s.parent_phone}"`,
        `"${(s.parent_guardian_name || "").replace(/"/g, '""')}"`,
        `"${s.institution_contact_number}"`,
        s.student_status,
        s.created_at.split("T")[0],
      ]);
    } else if (activeTab === "CATEGORY") {
      headers = ["Category Code", "Category Name", "Total Enrolled Students", "Percentage Share"];
      const total = stats?.totalStudents || 1;
      rows = (stats?.categoryDistribution || []).map((cat) => [
        cat.code,
        `"${cat.name}"`,
        cat.count,
        `${((cat.count / total) * 100).toFixed(1)}%`,
      ]);
    } else if (activeTab === "CLASS") {
      headers = ["Class / Grade Level", "Total Enrolled Students", "Percentage Share"];
      const total = stats?.totalStudents || 1;
      rows = (stats?.classDistribution || []).map((c) => [
        `"${c.class_name}"`,
        c.count,
        `${((c.count / total) * 100).toFixed(1)}%`,
      ]);
    } else if (activeTab === "INSTITUTION") {
      headers = ["Institution Name", "Total Enrolled Students", "Percentage Share"];
      const total = stats?.totalStudents || 1;
      rows = (stats?.institutionDistribution || []).map((i) => [
        `"${i.institution_name}"`,
        i.count,
        `${((i.count / total) * 100).toFixed(1)}%`,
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
    showNotice(`Exported ${rows.length} records to ${filename}`);
  };

  if (loading || !stats) {
    return (
      <div className="py-24">
        <LoadingState label="Aggregating student analytics & report metrics..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Page Header */}
      <PageHeader
        title="Student Reports & Demographic Analytics"
        description="Comprehensive category distribution, institutional breakdowns, and master student exports."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Students", href: "/students" },
          { label: "Reports" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="gap-1.5 text-xs print:hidden"
            >
              <Printer className="h-3.5 w-3.5 text-ink-secondary" />
              <span>Print Report</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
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

      {/* Notice Banner */}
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
                Total Students
              </span>
              <Users className="h-4 w-4 text-primary opacity-80" />
            </div>
            <div className="text-2xl font-bold text-ink-primary font-mono">
              {stats.totalStudents}
            </div>
            <span className="text-[10px] text-ink-muted block">Master Catalog</span>
          </CardContent>
        </Card>

        <Card className="border-border shadow-card bg-white">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Active Students
              </span>
              <CheckCircle2 className="h-4 w-4 text-success opacity-80" />
            </div>
            <div className="text-2xl font-bold text-success font-mono">
              {stats.activeStudents}
            </div>
            <span className="text-[10px] text-ink-muted block">Eligible entries</span>
          </CardContent>
        </Card>

        <Card className="border-border shadow-card bg-white">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Inactive Students
              </span>
              <XCircle className="h-4 w-4 text-error opacity-80" />
            </div>
            <div className="text-2xl font-bold text-ink-muted font-mono">
              {stats.inactiveStudents}
            </div>
            <span className="text-[10px] text-ink-muted block">Preserved records</span>
          </CardContent>
        </Card>

        <Card className="border-border shadow-card bg-white">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                School Students
              </span>
              <School className="h-4 w-4 text-[#2F5472] opacity-80" />
            </div>
            <div className="text-2xl font-bold text-ink-primary font-mono">
              {stats.schoolStudents}
            </div>
            <span className="text-[10px] text-ink-muted block">
              {((stats.schoolStudents / stats.totalStudents) * 100).toFixed(0)}% of total
            </span>
          </CardContent>
        </Card>

        <Card className="border-border shadow-card bg-white">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                College Students
              </span>
              <GraduationCap className="h-4 w-4 text-[#7A4B3A] opacity-80" />
            </div>
            <div className="text-2xl font-bold text-ink-primary font-mono">
              {stats.collegeStudents}
            </div>
            <span className="text-[10px] text-ink-muted block">
              {((stats.collegeStudents / stats.totalStudents) * 100).toFixed(0)}% of total
            </span>
          </CardContent>
        </Card>

        <Card className="border-border shadow-card bg-white">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Branch Students
              </span>
              <Building2 className="h-4 w-4 text-primary opacity-80" />
            </div>
            <div className="text-2xl font-bold text-primary font-mono">
              {stats.multiBranchStudents}
            </div>
            <span className="text-[10px] text-ink-muted block">Regional campuses</span>
          </CardContent>
        </Card>
      </div>

      {/* CATEGORY & INSTITUTION BREAKDOWN GRAPHS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Category Distribution Card */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold text-ink-primary">
                  Category Demographics
                </CardTitle>
              </div>
              <Badge variant="outline" className="text-[11px] font-mono border-border">
                5 Festival Categories
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 space-y-3.5">
            {stats.categoryDistribution.map((item, idx) => {
              const pct = ((item.count / stats.totalStudents) * 100).toFixed(0);
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink-primary">
                      {item.code}: {item.name}
                    </span>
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

        {/* Institution Distribution Card */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold text-ink-primary">
                  Top Participating Institutions
                </CardTitle>
              </div>
              <Badge variant="outline" className="text-[11px] font-mono border-border">
                {stats.institutionDistribution.length} Institutions
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 space-y-3.5">
            {stats.institutionDistribution.slice(0, 5).map((item, idx) => {
              const pct = ((item.count / stats.totalStudents) * 100).toFixed(0);
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink-primary truncate max-w-[260px]">
                      {item.institution_name}
                    </span>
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

      {/* DETAILED REPORT TABLE WITH TABS */}
      <Card className="border-border shadow-card bg-white">
        <CardHeader className="pb-3 border-b border-border">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <div>
                <CardTitle className="text-sm font-semibold text-ink-primary">
                  Detailed Student Rosters
                </CardTitle>
                <CardDescription className="text-xs text-ink-secondary">
                  Inspect student records across different analytical slices before exporting.
                </CardDescription>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "ALL", label: "Master Roster" },
                { id: "CATEGORY", label: "By Category" },
                { id: "CLASS", label: "By Class Grade" },
                { id: "INSTITUTION", label: "By Institution" },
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
          {activeTab === "ALL" && (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="w-[120px] text-xs font-semibold text-ink-primary">
                    Student ID
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Student Name
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Institution
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Class
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Category
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Parent Phone
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-center">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allStudents.map((s) => (
                  <TableRow key={s.id} className="hover:bg-[#FAFBF9] text-xs">
                    <TableCell className="font-mono text-primary font-semibold">
                      <Link href={`/students/${s.id}`} className="hover:underline">
                        {s.student_code}
                      </Link>
                    </TableCell>
                    <TableCell className="font-semibold text-ink-primary">
                      {s.student_name}
                    </TableCell>
                    <TableCell className="text-ink-secondary">
                      {s.institution_name} {s.branch_name ? `(${s.branch_name})` : ""}
                    </TableCell>
                    <TableCell className="text-ink-primary">
                      {s.class_name} {s.section ? `• ${s.section}` : ""}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] font-normal border-border bg-[#F5F8F6] text-[#315B49]">
                        {s.category_code}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-ink-secondary">
                      {s.parent_phone}
                    </TableCell>
                    <TableCell className="text-center">
                      <StatusBadge status={s.student_status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {activeTab === "CATEGORY" && (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="text-xs font-semibold text-ink-primary">Code</TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">Category Name</TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-right">Total Students</TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-right">Percentage Share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.categoryDistribution.map((c, idx) => (
                  <TableRow key={idx} className="text-xs">
                    <TableCell className="font-mono font-semibold text-primary">{c.code}</TableCell>
                    <TableCell className="font-medium text-ink-primary">{c.name}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">{c.count}</TableCell>
                    <TableCell className="text-right font-mono text-ink-secondary">
                      {((c.count / stats.totalStudents) * 100).toFixed(1)}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {activeTab === "CLASS" && (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="text-xs font-semibold text-ink-primary">Class / Grade Level</TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-right">Total Students</TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-right">Percentage Share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.classDistribution.map((c, idx) => (
                  <TableRow key={idx} className="text-xs">
                    <TableCell className="font-medium text-ink-primary">{c.class_name}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">{c.count}</TableCell>
                    <TableCell className="text-right font-mono text-ink-secondary">
                      {((c.count / stats.totalStudents) * 100).toFixed(1)}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {activeTab === "INSTITUTION" && (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="text-xs font-semibold text-ink-primary">Institution Name</TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-right">Enrolled Students</TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary text-right">Percentage Share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.institutionDistribution.map((i, idx) => (
                  <TableRow key={idx} className="text-xs">
                    <TableCell className="font-medium text-ink-primary">{i.institution_name}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">{i.count}</TableCell>
                    <TableCell className="text-right font-mono text-ink-secondary">
                      {((i.count / stats.totalStudents) * 100).toFixed(1)}%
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
