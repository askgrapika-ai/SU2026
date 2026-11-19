"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  GraduationCap,
  ArrowLeft,
  Trophy,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Calendar,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Teacher,
  TeacherCompetitionAssignment,
  CompetitionAssignmentType,
} from "@/types/teacher";
import { Competition } from "@/types/registration";
import {
  getTeacherByIdAction,
  assignCompetitionToTeacherAction,
  removeCompetitionAssignmentAction,
} from "@/lib/teachers/actions";
import { INITIAL_COMPETITIONS } from "@/lib/registrations/store";

export default function TeacherCompetitionAssignmentsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [isPending, startTransition] = useTransition();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [currentAssignments, setCurrentAssignments] = useState<TeacherCompetitionAssignment[]>([]);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState("");
  const [assignmentType, setAssignmentType] = useState<CompetitionAssignmentType>("COMPETITION_COORDINATOR");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadData = () => {
    startTransition(async () => {
      const res = await getTeacherByIdAction(id);
      if (res.success && "teacher" in res && res.teacher) {
        setTeacher(res.teacher);
        setCurrentAssignments(res.competitionAssignments || []);
      }
    });
  };

  useEffect(() => {
    if (id) loadData();
  }, [id]);

  const activeAssignedCompIds = new Set(
    currentAssignments.filter((a) => a.status === "ACTIVE").map((a) => a.competition_id)
  );

  const handleAssignCompetition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompetitionId) {
      setFeedback({ type: "error", text: "Please select a competition from the catalog." });
      return;
    }

    startTransition(async () => {
      const res = await assignCompetitionToTeacherAction(
        teacher!.id,
        selectedCompetitionId,
        assignmentType,
        notes
      );

      if (res.success) {
        setFeedback({
          type: "success",
          text: `Assigned ${teacher!.teacher_name} as ${assignmentType.replace(/_/g, " ")} successfully.`,
        });
        setSelectedCompetitionId("");
        setNotes("");
        loadData();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Failed to assign competition coordinator.",
        });
      }
      setTimeout(() => setFeedback(null), 5000);
    });
  };

  const handleRemoveAssignment = async (assignmentId: string) => {
    if (!confirm("Remove this competition coordinator assignment? The action will be logged.")) return;
    const res = await removeCompetitionAssignmentAction(assignmentId, teacher!.id, "Reassigned via coordinator portal");
    if (res.success) {
      setFeedback({ type: "success", text: "Competition assignment removed." });
      loadData();
    } else {
      setFeedback({ type: "error", text: res.error || "Failed to remove assignment." });
    }
    setTimeout(() => setFeedback(null), 4000);
  };

  const activeAssignments = currentAssignments.filter((a) => a.status === "ACTIVE");

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-3">
          <Link href={`/teachers/${id}`}>
            <Button variant="ghost" size="sm" className="h-9 w-9 p-0 text-[#64748B]">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
                Phase 6 • Competition Coordinator
              </span>
              <Badge variant="outline" className="border-[#829B91] text-[#829B91] bg-[#829B91]/10 text-[11px] font-mono">
                {teacher?.teacher_code}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1E293B] flex items-center gap-2">
              <Trophy className="h-6 w-6 text-[#D97706]" />
              Assign Competition Responsibilities
            </h1>
          </div>
        </div>
      </div>

      {/* Teacher Summary Strip */}
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <span className="text-[#94A3B8] block">Faculty Coordinator:</span>
          <span className="text-sm font-semibold text-[#1E293B]">{teacher?.teacher_name}</span>{" "}
          <span className="text-[#64748B]">({teacher?.designation})</span>
        </div>
        <div>
          <span className="text-[#94A3B8] block">Institution:</span>
          <span className="font-medium text-[#334155]">{teacher?.institution_name}</span>
        </div>
        <div>
          <span className="text-[#94A3B8] block">Active Coordinator Roles:</span>
          <span className="font-mono text-sm font-bold text-[#D97706]">
            {activeAssignments.length} Competitions
          </span>
        </div>
      </div>

      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-sm ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Assignment Form Card */}
      <form onSubmit={handleAssignCompetition} className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-[#F1F5F9]">
          <Trophy className="h-5 w-5 text-[#D97706]" />
          <h2 className="text-base font-semibold text-[#1E293B]">
            Assign to Cultural / Traditional Competition
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Select Competition (from 14 Core Competitions) <span className="text-rose-500">*</span>
            </label>
            <select
              value={selectedCompetitionId}
              onChange={(e) => setSelectedCompetitionId(e.target.value)}
              required
              className="w-full h-10 px-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#829B91]"
            >
              <option value="">-- Choose competition --</option>
              {INITIAL_COMPETITIONS.map((c: Competition) => {
                const isAlready = activeAssignedCompIds.has(c.id);
                return (
                  <option key={c.id} value={c.id} disabled={isAlready}>
                    {c.competition_code} • {c.name_english} ({c.name_telugu}) [Day {c.event_day}]
                    {isAlready ? " (Already Assigned)" : ""}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Coordinator Role <span className="text-rose-500">*</span>
            </label>
            <select
              value={assignmentType}
              onChange={(e) => setAssignmentType(e.target.value as CompetitionAssignmentType)}
              required
              className="w-full h-10 px-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#829B91]"
            >
              <option value="COMPETITION_COORDINATOR">COMPETITION_COORDINATOR (Overall In-charge)</option>
              <option value="INSTITUTION_COORDINATOR">INSTITUTION_COORDINATOR (School/College Lead)</option>
              <option value="TEAM_COORDINATOR">TEAM_COORDINATOR (Squad Escort & Mentor)</option>
              <option value="GENERAL_COORDINATOR">GENERAL_COORDINATOR (Hall & Stage Support)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Operational Instructions / Coordinator Notes (Optional)
            </label>
            <Input
              placeholder="e.g. In charge of student stage cues and audio check"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="bg-[#F8FAFC] text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            disabled={!selectedCompetitionId || isPending}
            className="bg-[#D97706] hover:bg-[#B45309] text-white shadow-sm text-sm"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add Competition Assignment
          </Button>
        </div>
      </form>

      {/* Active Competition Assignments Table */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className="p-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1E293B] flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[#D97706]" />
            Active Competition Assignments ({activeAssignments.length})
          </h2>
          <Badge variant="outline" className="border-amber-300 text-amber-800 text-xs">
            Live Schedule
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F1F5F9]/60 text-[#475569] font-medium text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Competition</th>
                <th className="px-4 py-3">Event Day</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Assigned Date</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {activeAssignments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-[#64748B]">
                    No competition coordinator responsibilities currently assigned to this teacher.
                  </td>
                </tr>
              ) : (
                activeAssignments.map((ca) => (
                  <tr key={ca.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#D97706]">
                      {ca.competition_code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#1E293B]">{ca.competition_name}</div>
                      {ca.competition_name_telugu && (
                        <div className="text-xs text-[#829B91]">{ca.competition_name_telugu}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="text-[11px] font-mono border-amber-300 bg-amber-50 text-amber-800">
                        Day {ca.event_day} (Dec {16 + ca.event_day})
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className="text-[10px] font-mono">
                        {ca.assignment_type.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#64748B]">
                      {new Date(ca.assigned_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveAssignment(ca.id)}
                        className="h-7 px-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 text-xs"
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
