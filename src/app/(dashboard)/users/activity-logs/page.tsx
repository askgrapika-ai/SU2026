"use client";

import React, { useState } from "react";
import {
  Activity,
  Search,
  Filter,
  ShieldCheck,
  Calendar,
  Lock,
  Download,
  FileText,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";
import { ActivityLog } from "@/types/auth";

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>(INITIAL_ACTIVITY_LOGS);
  const [searchQuery, setSearchQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState("ALL");

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.user_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.record_id && log.record_id.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesModule = moduleFilter === "ALL" || log.module === moduleFilter;

    return matchesSearch && matchesModule;
  });

  const handleExportCSV = () => {
    const headers = ["Activity ID", "Timestamp", "Actor", "Action", "Module", "Record ID", "Description"];
    const rows = filteredLogs.map((l) => [
      l.id,
      l.created_at,
      l.user_name,
      l.action,
      l.module,
      l.record_id || "N/A",
      `"${l.description.replace(/"/g, '""')}"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `BSU2026_Activity_Logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administrative Activity Logs"
        description="Immutable audit trail of user account management, role assignments, status changes, and critical security events."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "User Management", href: "/users" },
          { label: "Activity Logs" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="gap-2 text-xs font-medium"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </Button>
        }
      />

      {/* Filter and Search Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-muted pointer-events-none" />
              <Input
                placeholder="Search audit description, actor, or record ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs h-9 bg-[#FAFBFA]"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="w-48">
                <Select value={moduleFilter} onValueChange={setModuleFilter}>
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="All Modules" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Modules</SelectItem>
                    <SelectItem value="User Management">User Management</SelectItem>
                    <SelectItem value="Authentication">Authentication</SelectItem>
                    <SelectItem value="System Settings">System Settings</SelectItem>
                    <SelectItem value="Registrations">Registrations</SelectItem>
                    <SelectItem value="Competitions">Competitions</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(searchQuery || moduleFilter !== "ALL") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setModuleFilter("ALL");
                  }}
                  className="text-xs text-ink-muted hover:text-ink-primary"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audit Logs Table */}
      <Card>
        <CardHeader className="py-4 px-5 border-b border-border flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-semibold">
              Security Audit Stream
            </CardTitle>
            <Badge variant="outline" className="text-[10px]">
              {filteredLogs.length} events logged
            </Badge>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <Lock className="h-3 w-3 text-[#426C5B]" />
            <span>Immutable · Deletion Protected</span>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[140px]">Timestamp (IST)</TableHead>
                <TableHead className="w-[200px]">Actor</TableHead>
                <TableHead className="w-[140px]">Action</TableHead>
                <TableHead className="w-[140px]">Module</TableHead>
                <TableHead className="w-[110px]">Record ID</TableHead>
                <TableHead>Event Description</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-xs text-ink-muted">
                    No activity log events match your search criteria.
                  </TableCell>
                </TableRow>
              ) : (
                filteredLogs.map((log) => (
                  <TableRow key={log.id} className="hover:bg-[#FAFBFA]">
                    <TableCell className="font-mono text-[11px] text-ink-secondary whitespace-nowrap">
                      {new Date(log.created_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </TableCell>

                    <TableCell>
                      <span className="font-semibold text-xs text-ink-primary block">
                        {log.user_name}
                      </span>
                    </TableCell>

                    <TableCell>
                      <Badge variant="secondary" className="text-[10px] font-medium">
                        {log.action}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-xs text-ink-secondary">
                      {log.module}
                    </TableCell>

                    <TableCell className="font-mono text-xs text-ink-muted">
                      {log.record_id || "—"}
                    </TableCell>

                    <TableCell className="text-xs text-ink-primary">
                      {log.description}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
