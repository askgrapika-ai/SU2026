"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  GraduationCap,
  ArrowLeft,
  Building2,
  Phone,
  Mail,
  Edit,
  UserCheck,
  UserX,
  Users,
  Trophy,
  MapPin,
  Calendar,
  Clock,
  Trash2,
  Plus,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Teacher,
  TeacherStudentAssignment,
  TeacherCompetitionAssignment,
  TeacherVenueAssignment,
} from "@/types/teacher";
import {
  getTeacherByIdAction,
  toggleTeacherStatusAction,
  removeStudentAssignmentAction,
  removeCompetitionAssignmentAction,
} from "@/lib/teachers/actions";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";
import { ActivityLog } from "@/types/auth";

export default function TeacherProfilePage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [isPending, startTransition] = useTransition();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [studentAssignments, setStudentAssignments] = useState<TeacherStudentAssignment[]>([]);
  const [competitionAssignments, setCompetitionAssignments] = useState<TeacherCompetitionAssignment[]>([]);
  const [venueAssignments, setVenueAssignments] = useState<TeacherVenueAssignment[]>([]);
  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadProfile = () => {
    startTransition(async () => {
      const res = await getTeacherByIdAction(id);
      if (res.success && "teacher" in res && res.teacher) {
        setTeacher(res.teacher);
        setStudentAssignments(res.studentAssignments || []);
        setCompetitionAssignments(res.competitionAssignments || []);
        setVenueAssignments(res.venueAssignments || []);
      }
    });
  };

  useEffect(() => {
    if (id) {
      loadProfile();
    }
  }, [id]);

  const handleToggleStatus = async () => {
    if (!teacher) return;
    const newStatus = teacher.teacher_status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const res = await toggleTeacherStatusAction(teacher.id, newStatus);
    if (res.success) {
      setNotification({
        type: "success",
        text: `Teacher status updated to ${newStatus}. Historical assignments preserved.`,
      });
      loadProfile();
    } else {
      setNotification({ type: "error", text: res.error || "Failed to update status." });
    }
    setTimeout(() => setNotification(null), 4000);
  };

  const handleRemoveStudentAssignment = async (assignmentId: string) => {
    if (!confirm("Remove this student assignment? The historical audit log will be preserved.")) return;
    const res = await removeStudentAssignmentAction(assignmentId, teacher!.id, "Coordinator reassignment");
    if (res.success) {
      setNotification({
        type: "success",
        text: "Student assignment removed successfully.",
      });
      loadProfile();
    } else {
      setNotification({ type: "error", text: res.error || "Failed to remove assignment." });
    }
    setTimeout(() => setNotification(null), 4000);
  };

  const handleRemoveCompetitionAssignment = async (assignmentId: string) => {
    if (!confirm("Remove this competition coordinator assignment? Audit history will be preserved.")) return;
    const res = await removeCompetitionAssignmentAction(assignmentId, teacher!.id, "Schedule rotation");
    if (res.success) {
      setNotification({
        type: "success",
        text: "Competition assignment removed successfully.",
      });
      loadProfile();
    } else {
      setNotification({ type: "error", text: res.error || "Failed to remove assignment." });
    }
    setTimeout(() => setNotification(null), 4000);
  };

  if (!teacher && !isPending) {
    return (
      <div className="p-12 text-center">
        <GraduationCap className="h-12 w-12 text-[#CBD5E1] mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-[#1E293B]">Teacher Profile Not Found</h2>
        <p className="text-sm text-[#64748B] mt-1">
          The requested teacher record could not be loaded or may have been archived.
        </p>
        <Link href="/teachers">
          <Button variant="outline" className="mt-4 border-[#CBD5E1]">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back to Directory
          </Button>
        </Link>
      </div>
    );
  }

  // Filter relevant activity logs
  const teacherLogs = INITIAL_ACTIVITY_LOGS.filter(
    (log: ActivityLog) =>
      log.module === "Teachers" &&
      (log.record_id === teacher?.id || (teacher && log.description.includes(teacher.teacher_code)))
  );

  const activeStudents = studentAssignments.filter((a) => a.status === "ACTIVE");
  const activeComps = competitionAssignments.filter((a) => a.status === "ACTIVE");

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Top Navigation */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-3">
          <Link href="/teachers">
            <Button variant="ghost" size="sm" className="h-9 w-9 p-0 text-[#64748B]">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#829B91]">
                Faculty Dossier
              </span>
              <Badge variant="outline" className="border-[#829B91] text-[#829B91] bg-[#829B91]/10 text-[11px] font-mono">
                {teacher?.teacher_code}
              </Badge>
              <Badge
                variant="secondary"
                className={`text-[10px] ${
                  teacher?.teacher_status === "ACTIVE"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-600 border-slate-200"
                }`}
              >
                {teacher?.teacher_status}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1E293B]">
              {teacher?.teacher_name}
            </h1>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <Link href={`/teachers/${teacher?.id}/students`}>
            <Button size="sm" variant="outline" className="border-[#CBD5E1] text-[#334155]">
              <Users className="h-4 w-4 mr-1.5 text-[#829B91]" />
              Manage Students
            </Button>
          </Link>
          <Link href={`/teachers/${teacher?.id}/competitions`}>
            <Button size="sm" variant="outline" className="border-[#CBD5E1] text-[#334155]">
              <Trophy className="h-4 w-4 mr-1.5 text-[#D97706]" />
              Assign Competition
            </Button>
          </Link>
          <Link href={`/teachers/${teacher?.id}/edit`}>
            <Button size="sm" variant="outline" className="border-[#CBD5E1] text-[#334155]">
              <Edit className="h-4 w-4 mr-1.5" />
              Edit Profile
            </Button>
          </Link>
          <Button
            size="sm"
            onClick={handleToggleStatus}
            variant={teacher?.teacher_status === "ACTIVE" ? "outline" : "default"}
            className={
              teacher?.teacher_status === "ACTIVE"
                ? "border-amber-300 text-amber-700 hover:bg-amber-50"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }
          >
            {teacher?.teacher_status === "ACTIVE" ? (
              <>
                <UserX className="h-4 w-4 mr-1.5" />
                Deactivate
              </>
            ) : (
              <>
                <UserCheck className="h-4 w-4 mr-1.5" />
                Activate
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Action Notification */}
      {notification && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-sm ${
            notification.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {notification.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0" />
          )}
          <span>{notification.text}</span>
        </div>
      )}

      {/* Grid of Sections */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* SECTION A: TEACHER INFORMATION */}
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Section A: Faculty Profile
            </h2>
            <ShieldCheck className="h-4 w-4 text-[#829B91]" />
          </div>

          <div className="space-y-2 text-sm">
            <div>
              <span className="text-xs text-[#94A3B8] block">Permanent Teacher ID</span>
              <span className="font-mono font-semibold text-[#829B91] text-base">
                {teacher?.teacher_code}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#94A3B8] block">Full Name</span>
              <span className="font-medium text-[#1E293B]">{teacher?.teacher_name}</span>
            </div>
            <div>
              <span className="text-xs text-[#94A3B8] block">Designation</span>
              <span className="text-[#334155]">{teacher?.designation}</span>
            </div>
            <div>
              <span className="text-xs text-[#94A3B8] block">Department / Faculty</span>
              <span className="text-[#334155]">{teacher?.department || "General Academic"}</span>
            </div>
            <div>
              <span className="text-xs text-[#94A3B8] block">Profile Status</span>
              <span className="font-medium text-[#334155]">{teacher?.teacher_status}</span>
            </div>
            {teacher?.notes && (
              <div className="pt-2 border-t border-[#F1F5F9]">
                <span className="text-xs text-[#94A3B8] block">Coordinator Notes</span>
                <p className="text-xs text-[#475569] italic mt-0.5">{teacher.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* SECTION B: INSTITUTION INFORMATION */}
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Section B: Institution Affiliation
            </h2>
            <Building2 className="h-4 w-4 text-[#829B91]" />
          </div>

          <div className="space-y-2 text-sm">
            <div>
              <span className="text-xs text-[#94A3B8] block">Institution Name</span>
              <span className="font-medium text-[#1E293B]">{teacher?.institution_name}</span>
            </div>
            <div>
              <span className="text-xs text-[#94A3B8] block">Institution Code & Type</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="font-mono text-xs text-[#64748B]">{teacher?.institution_code}</span>
                <Badge
                  variant="secondary"
                  className={`text-[10px] ${
                    teacher?.institution_type === "SCHOOL"
                      ? "bg-blue-50 text-blue-700 border-blue-200"
                      : "bg-purple-50 text-purple-700 border-purple-200"
                  }`}
                >
                  {teacher?.institution_type}
                </Badge>
              </div>
            </div>
            <div>
              <span className="text-xs text-[#94A3B8] block">Campus / Branch</span>
              <span className="text-[#334155]">
                {teacher?.branch_name ? teacher.branch_name : "Main Campus (Institution-Wide)"}
              </span>
            </div>
            <div className="pt-2 border-t border-[#F1F5F9]">
              <span className="text-xs text-[#94A3B8] block">Registered On</span>
              <span className="text-xs text-[#64748B]">
                {teacher?.created_at ? new Date(teacher.created_at).toLocaleDateString() : "-"}
              </span>
            </div>
          </div>
        </div>

        {/* SECTION C: CONTACT INFORMATION */}
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Section C: Contact Information
            </h2>
            <Phone className="h-4 w-4 text-[#829B91]" />
          </div>

          <div className="space-y-2 text-sm">
            <div>
              <span className="text-xs text-[#94A3B8] block">Primary Phone</span>
              <span className="font-mono text-sm font-medium text-[#1E293B] flex items-center gap-1.5 mt-0.5">
                <Phone className="h-3.5 w-3.5 text-[#829B91]" />
                {teacher?.contact_number}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#94A3B8] block">Alternate Phone</span>
              <span className="font-mono text-sm text-[#475569]">
                {teacher?.alternate_contact_number || "None provided"}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#94A3B8] block">Email Address</span>
              {teacher?.email ? (
                <span className="text-sm text-[#334155] flex items-center gap-1.5 mt-0.5">
                  <Mail className="h-3.5 w-3.5 text-[#829B91]" />
                  {teacher.email}
                </span>
              ) : (
                <span className="text-xs text-[#94A3B8]">None provided</span>
              )}
            </div>
            <div className="pt-2 border-t border-[#F1F5F9] text-xs text-[#64748B]">
              <span>Teacher contact details are protected and accessible only to authorized event coordinators.</span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION D: STUDENT ASSIGNMENTS */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className="p-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#829B91]" />
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Section D: Student Mentorship Allocations ({activeStudents.length} Active)
            </h2>
          </div>
          <Link href={`/teachers/${teacher?.id}/students`}>
            <Button size="sm" className="bg-[#829B91] hover:bg-[#728B81] text-white text-xs h-8">
              <Plus className="h-3.5 w-3.5 mr-1" />
              Assign Students
            </Button>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F1F5F9]/60 text-[#475569] font-medium text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Student ID</th>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Class & Category</th>
                <th className="px-4 py-3">Assignment Role</th>
                <th className="px-4 py-3">Assigned Date</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {activeStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#64748B] text-xs">
                    No students currently assigned to this teacher. Click "Assign Students" to link students from the same institution.
                  </td>
                </tr>
              ) : (
                activeStudents.map((assignment) => (
                  <tr key={assignment.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#829B91]">
                      <Link href={`/students/${assignment.student_id}`} className="hover:underline">
                        {assignment.student_code}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1E293B]">
                      <Link href={`/students/${assignment.student_id}`} className="hover:text-[#829B91]">
                        {assignment.student_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#475569]">
                      <div>{assignment.class_name}</div>
                      <div className="text-[11px] text-[#829B91] font-medium">{assignment.category_name}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="text-[10px] font-mono border-[#CBD5E1]">
                        {assignment.assignment_type.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#64748B]">
                      {new Date(assignment.assigned_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveStudentAssignment(assignment.id)}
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

      {/* SECTION E: COMPETITION ASSIGNMENTS */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className="p-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#D97706]" />
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Section E: Competition Coordinator Assignments ({activeComps.length} Active)
            </h2>
          </div>
          <Link href={`/teachers/${teacher?.id}/competitions`}>
            <Button size="sm" className="bg-[#D97706] hover:bg-[#B45309] text-white text-xs h-8">
              <Plus className="h-3.5 w-3.5 mr-1" />
              Assign Competition
            </Button>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F1F5F9]/60 text-[#475569] font-medium text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Competition ID</th>
                <th className="px-4 py-3">Competition Name</th>
                <th className="px-4 py-3">Event Day</th>
                <th className="px-4 py-3">Coordinator Role</th>
                <th className="px-4 py-3">Assigned Date</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {activeComps.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#64748B] text-xs">
                    No competition coordinator responsibilities currently assigned. Click "Assign Competition" to connect with the 14 festival competitions.
                  </td>
                </tr>
              ) : (
                activeComps.map((ca) => (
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
                        onClick={() => handleRemoveCompetitionAssignment(ca.id)}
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

      {/* SECTION F: VENUE ASSIGNMENTS (PREPARED ARCHITECTURE) */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-5 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#829B91]" />
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Section F: Venue Assignment Architecture (Phase 8 Preparation)
            </h2>
          </div>
          <Badge variant="outline" className="border-[#829B91] text-[#829B91] bg-[#829B91]/10 text-[10px]">
            Future Event Workflow
          </Badge>
        </div>

        <p className="text-xs text-[#64748B]">
          Database table <code className="font-mono text-[#829B91]">teacher_venue_assignments</code> is established with foreign key compatibility ready for Phase 8 Venue Management. In accordance with strict phase boundaries, full venue scheduling workflows will activate in Phase 8.
        </p>

        {venueAssignments.length > 0 ? (
          <div className="space-y-2 pt-2">
            {venueAssignments.map((va) => (
              <div
                key={va.id}
                className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-medium text-[#1E293B] block">{va.venue_name}</span>
                  <span className="text-[#64748B]">Role: {va.assignment_type.replace(/_/g, " ")}</span>
                </div>
                <Badge variant="outline" className="text-[10px] border-emerald-300 text-emerald-700">
                  {va.status}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] text-xs text-[#64748B] italic">
            No active venue allocations for this teacher. Venue duty schedules will be managed through the Phase 8 Venue Management module.
          </div>
        )}
      </div>

      {/* SECTION G: ACTIVITY HISTORY */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-5 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#64748B]" />
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Section G: Activity Audit History
            </h2>
          </div>
          <span className="text-xs text-[#94A3B8]">Immutable system audit trail</span>
        </div>

        {teacherLogs.length === 0 ? (
          <p className="text-xs text-[#94A3B8] italic">No recent administrative modifications recorded.</p>
        ) : (
          <div className="space-y-2">
            {teacherLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-3 p-2.5 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] text-xs"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-[#829B91] mt-1.5 flex-shrink-0" />
                <div className="flex-1">
                  <div className="text-[#1E293B] font-medium">{log.description}</div>
                  <div className="text-[11px] text-[#94A3B8] flex items-center gap-2 mt-0.5">
                    <span>Actor: {log.user_name}</span>
                    <span>•</span>
                    <span>{new Date(log.created_at).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
