"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Users,
  GraduationCap,
  Plus,
  Trash2,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Phone,
  Building2,
  RefreshCw,
} from "lucide-react";
import { CompetitionSchedule, ScheduleTeacherAssignment } from "@/types/schedule";
import { Teacher } from "@/types/teacher";
import { getTeachersAction } from "@/lib/teachers/actions";
import {
  getScheduleByIdAction,
  getScheduleTeachersAction,
  assignTeacherToScheduleAction,
  removeTeacherFromScheduleAction,
} from "@/lib/schedules/actions";
import { toast } from "@/lib/toast";

export default function ScheduleTeacherAssignmentPage() {
  const params = useParams();
  const scheduleId = params?.id as string;

  const [schedule, setSchedule] = useState<CompetitionSchedule | null>(null);
  const [assignedTeachers, setAssignedTeachers] = useState<ScheduleTeacherAssignment[]>([]);
  const [availableTeachers, setAvailableTeachers] = useState<Teacher[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form State
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [assignmentType, setAssignmentType] = useState<
    "STAGE_COORDINATOR" | "TIMEKEEPER" | "JUDGE_ASSISTANT" | "BACKSTAGE_MANAGER"
  >("STAGE_COORDINATOR");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    if (!scheduleId) return;
    setIsLoading(true);
    try {
      const [schedRes, teachRes, availRes] = await Promise.all([
        getScheduleByIdAction(scheduleId),
        getScheduleTeachersAction(scheduleId),
        getTeachersAction({ limit: 100 }),
      ]);

      if (schedRes.success && "schedule" in schedRes && schedRes.schedule) {
        setSchedule(schedRes.schedule);
      }
      if (teachRes.success && teachRes.teachers) {
        setAssignedTeachers(teachRes.teachers);
      }
      if (availRes.success && availRes.teachers) {
        setAvailableTeachers(availRes.teachers);
        if (availRes.teachers.length > 0) {
          setSelectedTeacherId(availRes.teachers[0].id);
        }
      }
    } catch (err) {
      toast.error("Failed to load teacher assignments.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [scheduleId]);

  const handleAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedule || !selectedTeacherId) return;

    setIsSubmitting(true);
    try {
      const res = await assignTeacherToScheduleAction({
        schedule_id: schedule.id,
        teacher_id: selectedTeacherId,
        assignment_type: assignmentType,
      });

      if (res.success && res.assignment) {
        toast.success("Faculty coordinator assigned to this schedule session.");
        loadData();
      } else {
        toast.error(res.error || "Failed to assign teacher.");
      }
    } catch (err) {
      toast.error("Error assigning teacher.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemove = async (assignmentId: string) => {
    if (!schedule) return;
    if (!window.confirm("Remove this faculty assignment from the schedule?")) return;

    const res = await removeTeacherFromScheduleAction(assignmentId, schedule.id);
    if (res.success) {
      toast.success("Teacher assignment removed.");
      loadData();
    } else {
      toast.error(res.error || "Failed to remove assignment.");
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 text-center">
        <RefreshCw className="w-8 h-8 animate-spin text-[#426C5B] mx-auto mb-3" />
        <p className="text-sm font-medium text-[#1F2923]">Loading faculty assignment console...</p>
      </div>
    );
  }

  if (!schedule) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-[#52635B]">Schedule not found.</p>
        <Link href="/event/schedules" className="text-xs text-[#426C5B] font-semibold mt-2 block">
          Back to Schedules
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div>
        <Link
          href={`/event/schedules/${schedule.id}`}
          className="inline-flex items-center gap-1.5 text-xs text-[#52635B] hover:text-[#426C5B] transition-colors mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Slot Console
        </Link>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#426C5B] mb-1">
          <span className="inline-block w-2 h-2 rounded-full bg-[#426C5B]"></span>
          Phase 8 • Faculty & Stage Management Integration
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1F2923]">
          Faculty Stage Assignments: {schedule.schedule_code}
        </h1>
        <p className="text-sm text-[#52635B]">
          Assign and coordinate faculty stage coordinators, timekeepers, and backstage managers for {schedule.competition_name_english}
        </p>
      </div>

      {/* Assignment Form */}
      <div className="bg-white rounded-xl border border-[#E2E8E4] p-5 space-y-4 shadow-xs">
        <h2 className="text-sm font-bold text-[#1F2923] flex items-center gap-2 border-b border-[#F0F4F2] pb-3">
          <Plus className="w-4 h-4 text-[#426C5B]" />
          Assign Faculty Member to Session
        </h2>

        <form onSubmit={handleAssignTeacher} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1">
            <label className="block text-xs font-semibold text-[#1F2923] mb-1">
              Select Teacher <span className="text-rose-500">*</span>
            </label>
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
              required
            >
              {availableTeachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.teacher_code} - {t.teacher_name} ({t.institution_name})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1">
            <label className="block text-xs font-semibold text-[#1F2923] mb-1">
              Role / Designation <span className="text-rose-500">*</span>
            </label>
            <select
              value={assignmentType}
              onChange={(e) => setAssignmentType(e.target.value as any)}
              className="w-full px-3 py-2 bg-[#FAFCFB] border border-[#E2E8E4] rounded-lg text-xs text-[#1F2923] focus:outline-none focus:ring-1 focus:ring-[#426C5B]"
              required
            >
              <option value="STAGE_COORDINATOR">Stage Coordinator</option>
              <option value="TIMEKEEPER">Official Timekeeper</option>
              <option value="JUDGE_ASSISTANT">Judge Assistant</option>
              <option value="BACKSTAGE_MANAGER">Backstage Manager</option>
            </select>
          </div>

          <div className="md:col-span-1 flex items-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#426C5B] text-white rounded-lg text-xs font-semibold hover:bg-[#35584A] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {isSubmitting ? "Assigning..." : "Assign to Session"}
            </button>
          </div>
        </form>
      </div>

      {/* Assigned Faculty Table */}
      <div className="bg-white rounded-xl border border-[#E2E8E4] overflow-hidden shadow-xs">
        <div className="p-4 border-b border-[#E2E8E4] bg-[#FAFCFB] flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#1F2923] flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-[#426C5B]" />
            Assigned Faculty Coordinators ({assignedTeachers.length})
          </h3>
          <span className="text-xs text-[#52635B]">Active for this scheduled session</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F0F4F2] text-[#1F2923] font-semibold border-b border-[#E2E8E4]">
              <tr>
                <th className="py-3 px-4">Teacher Code</th>
                <th className="py-3 px-4">Faculty Name</th>
                <th className="py-3 px-4">Institution</th>
                <th className="py-3 px-3">Session Role</th>
                <th className="py-3 px-3">Contact</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F4F2] text-[#1F2923]">
              {assignedTeachers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#52635B]">
                    No faculty members assigned to this schedule session yet.
                  </td>
                </tr>
              ) : (
                assignedTeachers.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FAFCFB] transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-[#426C5B]">
                      {t.teacher_code}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#1F2923]">{t.teacher_name}</td>
                    <td className="py-3 px-4 text-[#52635B]">{t.institution_name}</td>
                    <td className="py-3 px-3">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 font-medium border border-teal-200">
                        {t.assignment_type}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#52635B] font-mono">
                      {t.phone_number || "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleRemove(t.id)}
                        className="p-1 rounded text-rose-600 hover:bg-rose-50"
                        title="Remove Assignment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
