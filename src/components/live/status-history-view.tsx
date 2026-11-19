"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CompetitionStatusHistory } from "@/types/live";
import { LiveStatusBadge } from "./live-status-badge";
import {
  Clock,
  Radio,
  Search,
  Filter,
  ShieldCheck,
  Bot,
  User,
  ArrowRight,
  Download,
  Flame,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface StatusHistoryViewProps {
  initialHistory: CompetitionStatusHistory[];
}

export function StatusHistoryView({ initialHistory }: StatusHistoryViewProps) {
  const [history, setHistory] = useState<CompetitionStatusHistory[]>(initialHistory);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAction, setSelectedAction] = useState("ALL");

  const filteredHistory = history.filter((h) => {
    if (selectedAction !== "ALL" && h.action !== selectedAction) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        h.competition_name_english.toLowerCase().includes(q) ||
        h.competition_code.toLowerCase().includes(q) ||
        (h.schedule_code && h.schedule_code.toLowerCase().includes(q)) ||
        (h.venue_name && h.venue_name.toLowerCase().includes(q)) ||
        h.performed_by_name.toLowerCase().includes(q) ||
        (h.reason && h.reason.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const exportHistoryCsv = () => {
    const headers = [
      "History ID",
      "Timestamp (IST)",
      "Competition Code",
      "Competition Name",
      "Schedule Code",
      "Venue Name",
      "Action",
      "Previous Status",
      "New Status",
      "Actor",
      "Is System",
      "Reason",
    ];

    const rows = filteredHistory.map((h) => [
      h.id,
      new Date(h.performed_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      h.competition_code,
      `"${h.competition_name_english.replace(/"/g, '""')}"`,
      h.schedule_code || "",
      `"${(h.venue_name || "").replace(/"/g, '""')}"`,
      h.action,
      h.previous_status,
      h.new_status,
      `"${h.performed_by_name.replace(/"/g, '""')}"`,
      h.is_system_action ? "YES" : "NO",
      `"${(h.reason || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `BSU2026_Live_Status_History_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-slate-100 text-slate-700 rounded-lg">
              <Clock className="h-6 w-6 text-slate-800" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Competition Status Audit History
              </h1>
              <p className="text-sm text-slate-500">
                Immutable, append-only chronological audit log of all stage transitions, administrative actions, and reason justifications.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={exportHistoryCsv}
            className="text-xs border-slate-300 gap-1.5"
          >
            <Download className="h-3.5 w-3.5 text-slate-600" />
            Export Audit CSV
          </Button>
          <Link href="/live">
            <Button variant="outline" size="sm" className="border-slate-300 text-xs gap-1.5">
              <Radio className="h-3.5 w-3.5 text-rose-600" />
              Live Dashboard
            </Button>
          </Link>
          <Link href="/live/control">
            <Button variant="default" size="sm" className="bg-[#829B91] hover:bg-[#6f857d] text-white text-xs gap-1.5 shadow-sm">
              <Flame className="h-3.5 w-3.5" />
              Stage Control
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. Security & Immutability Notice */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="text-slate-700">
            <strong>Immutable Audit Ledger:</strong> Records cannot be altered or removed by ordinary members. System automated triggers are verified with SYSTEM action badges.
          </span>
        </div>
        <span className="px-2.5 py-1 rounded bg-white border border-slate-300 font-mono text-slate-700 font-semibold shrink-0">
          {filteredHistory.length} Logged Transitions
        </span>
      </div>

      {/* 3. Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={selectedAction}
            onChange={(e) => setSelectedAction(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium"
          >
            <option value="ALL">All Actions</option>
            <option value="START">START</option>
            <option value="PAUSE">PAUSE</option>
            <option value="RESUME">RESUME</option>
            <option value="COMPLETE">COMPLETE</option>
            <option value="CANCEL">CANCEL</option>
            <option value="RESCHEDULED">RESCHEDULED</option>
            <option value="ADMIN_CORRECTION">ADMIN_CORRECTION</option>
          </select>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by contest, venue, actor, or reason..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-xs border-slate-300"
          />
        </div>
      </div>

      {/* 4. Audit Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Timestamp (IST)</th>
                <th className="py-3 px-4">Competition & Slot</th>
                <th className="py-3 px-4">Venue</th>
                <th className="py-3 px-4">Transition</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Justification / Reason</th>
                <th className="py-3 px-4 text-right">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredHistory.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                    {new Date(item.performed_at).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-900 block">
                      {item.competition_name_english}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {item.competition_code} {item.schedule_code ? `• ${item.schedule_code}` : ""}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700">
                    {item.venue_name || "--"}
                  </td>
                  <td className="py-3 px-4">
                    <div className="inline-flex items-center gap-1.5">
                      <span className="font-mono text-[11px] text-slate-500">{item.previous_status}</span>
                      <ArrowRight className="h-3 w-3 text-slate-400" />
                      <LiveStatusBadge status={item.new_status} showIcon={false} className="text-[10px]" />
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded font-mono font-semibold text-[11px] bg-slate-100 text-slate-800 border">
                      {item.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700 italic max-w-xs">
                    "{item.reason || "Stage status update"}"
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1 justify-end font-medium text-slate-900">
                      {item.is_system_action ? (
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold inline-flex items-center gap-1">
                          <Bot className="h-3 w-3" />
                          SYSTEM
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-800">
                          <User className="h-3 w-3 text-slate-400" />
                          {item.performed_by_name}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
