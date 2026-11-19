"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  GraduationCap,
  ArrowLeft,
  Users,
  Search,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Building2,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Teacher,
  TeacherStudentAssignment,
  StudentAssignmentType,
} from "@/types/teacher";
import { Student } from "@/types/student";
import {
  getTeacherByIdAction,
  assignStudentsToTeacherAction,
  removeStudentAssignmentAction,
} from "@/lib/teachers/actions";
import { INITIAL_STUDENTS } from "@/lib/students/store";

export default function TeacherStudentAssignmentsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [isPending, startTransition] = useTransition();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [currentAssignments, setCurrentAssignments] = useState<TeacherStudentAssignment[]>([]);
  const [searchStudentQuery, setSearchStudentQuery] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [assignmentType, setAssignmentType] = useState<StudentAssignmentType>("STUDENT_COORDINATOR");
  const [notes, setNotes] = useState("");
  const [allowCrossBranch, setAllowCrossBranch] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadData = () => {
    startTransition(async () => {
      const res = await getTeacherByIdAction(id);
      if (res.success && "teacher" in res && res.teacher) {
        setTeacher(res.teacher);
        setCurrentAssignments(res.studentAssignments || []);
      }
    });
  };

  useEffect(() => {
    if (id) loadData();
  }, [id]);

  // Filter candidate students:
  // Must belong to teacher's institution
  // If branch assigned & allowCrossBranch is false, must match branch
  // Must be ACTIVE
  const activeAssignedStudentIds = new Set(
    currentAssignments.filter((a) => a.status === "ACTIVE").map((a) => a.student_id)
  );

  const candidateStudents = INITIAL_STUDENTS.filter((s) => {
    if (!teacher) return false;
    // Same institution
    if (s.institution_id !== teacher.institution_id) return false;
    // Inactive students excluded by default
    if (s.student_status !== "ACTIVE") return false;
    // Branch constraint unless overridden
    if (teacher.branch_id && !allowCrossBranch) {
      if (s.branch_id !== teacher.branch_id) return false;
    }
    // Search query filter
    if (searchStudentQuery.trim()) {
      const q = searchStudentQuery.trim().toLowerCase();
      const matchName = s.student_name.toLowerCase().includes(q);
      const matchCode = s.student_code.toLowerCase().includes(q);
      const matchClass = s.class_name.toLowerCase().includes(q);
      return matchName || matchCode || matchClass;
    }
    return true;
  });

  const handleToggleSelectStudent = (studentId: string) => {
    if (selectedStudentIds.includes(studentId)) {
      setSelectedStudentIds(selectedStudentIds.filter((sid) => sid !== studentId));
    } else {
      setSelectedStudentIds([...selectedStudentIds, studentId]);
    }
  };

  const handleSelectAll = () => {
    const unassignedCandidateIds = candidateStudents
      .filter((s) => !activeAssignedStudentIds.has(s.id))
      .map((s) => s.id);
    setSelectedStudentIds(unassignedCandidateIds);
  };

  const handleClearSelection = () => {
    setSelectedStudentIds([]);
  };

  const handleAssignStudents = async () => {
    if (selectedStudentIds.length === 0) {
      setFeedback({ type: "error", text: "Please select at least one student to assign." });
      return;
    }

    startTransition(async () => {
      const res = await assignStudentsToTeacherAction(
        teacher!.id,
        selectedStudentIds,
        assignmentType,
        notes
      );

      if (res.success) {
        setFeedback({
          type: "success",
          text: `Successfully assigned ${res.assignedCount} student(s) to ${teacher!.teacher_name}.`,
        });
        setSelectedStudentIds([]);
        setNotes("");
        loadData();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Failed to complete student assignments.",
        });
      }
      setTimeout(() => setFeedback(null), 5000);
    });
  };

  const handleRemoveAssignment = async (assignmentId: string) => {
    if (!confirm("Remove this student assignment? The action will be logged in the audit trail.")) return;
    const res = await removeStudentAssignmentAction(assignmentId, teacher!.id, "Reassigned from student portal");
    if (res.success) {
      setFeedback({ type: "success", text: "Student assignment removed successfully." });
      loadData();
    } else {
      setFeedback({ type: "error", text: res.error || "Failed to remove assignment." });
    }
    setTimeout(() => setFeedback(null), 4000);
  };

  const activeAssignments = currentAssignments.filter((a) => a.status === "ACTIVE");

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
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
              <span className="text-xs font-semibold uppercase tracking-wider text-[#829B91]">
                Phase 6 • Mentorship Manager
              </span>
              <Badge variant="outline" className="border-[#829B91] text-[#829B91] bg-[#829B91]/10 text-[11px] font-mono">
                {teacher?.teacher_code}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1E293B] flex items-center gap-2">
              <Users className="h-6 w-6 text-[#829B91]" />
              Manage Student Assignments
            </h1>
          </div>
        </div>
      </div>

      {/* Teacher Summary Strip */}
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <span className="text-[#94A3B8] block">Assigned Faculty:</span>
          <span className="text-sm font-semibold text-[#1E293B]">{teacher?.teacher_name}</span>{" "}
          <span className="text-[#64748B]">({teacher?.designation})</span>
        </div>
        <div>
          <span className="text-[#94A3B8] block">Institution & Branch:</span>
          <span className="font-medium text-[#334155]">{teacher?.institution_name}</span>{" "}
          {teacher?.branch_name && <span className="text-[#829B91]">({teacher.branch_name})</span>}
        </div>
        <div>
          <span className="text-[#94A3B8] block">Currently Mentoring:</span>
          <span className="font-mono text-sm font-bold text-[#829B91]">
            {activeAssignments.length} Students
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

      {/* Main Two-Column Layout: Assign New (Left) + Current Roster (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Candidate Selection & Assign Form (7 cols) */}
        <div className="lg:col-span-7 bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Step 1: Select Students to Assign
            </h2>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSelectAll}
                className="h-7 text-xs text-[#829B91]"
              >
                Select All
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearSelection}
                className="h-7 text-xs text-[#94A3B8]"
              >
                Clear
              </Button>
            </div>
          </div>

          {/* Search Candidate Students */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
            <Input
              placeholder="Search candidate students by name, ID or class..."
              value={searchStudentQuery}
              onChange={(e) => setSearchStudentQuery(e.target.value)}
              className="pl-9 bg-[#F8FAFC] text-sm"
            />
          </div>

          {/* Cross-Branch Override Toggle */}
          {teacher?.branch_id && (
            <div className="flex items-center gap-2 text-xs text-[#64748B] bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E2E8F0]">
              <input
                type="checkbox"
                id="crossBranch"
                checked={allowCrossBranch}
                onChange={(e) => setAllowCrossBranch(e.target.checked)}
                className="rounded border-[#CBD5E1] text-[#829B91] focus:ring-[#829B91]"
              />
              <label htmlFor="crossBranch" className="cursor-pointer">
                Allow cross-branch assignments (show students from other branches of this institution)
              </label>
            </div>
          )}

          {/* Student Candidates List */}
          <div className="max-h-64 overflow-y-auto border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
            {candidateStudents.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#64748B]">
                No matching active students found for this institution.
              </div>
            ) : (
              candidateStudents.map((s) => {
                const isAlreadyAssigned = activeAssignedStudentIds.has(s.id);
                const isSelected = selectedStudentIds.includes(s.id);

                return (
                  <div
                    key={s.id}
                    onClick={() => {
                      if (!isAlreadyAssigned) handleToggleSelectStudent(s.id);
                    }}
                    className={`p-3 flex items-center justify-between text-xs transition-colors ${
                      isAlreadyAssigned
                        ? "bg-slate-50 opacity-60 cursor-not-allowed"
                        : isSelected
                        ? "bg-[#829B91]/10 border-l-4 border-[#829B91] cursor-pointer"
                        : "hover:bg-[#F8FAFC] cursor-pointer"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={isAlreadyAssigned}
                        onChange={() => {}}
                        className="rounded border-[#CBD5E1] text-[#829B91] focus:ring-[#829B91]"
                      />
                      <div>
                        <div className="font-medium text-[#1E293B]">
                          {s.student_name}
                        </div>
                        <div className="text-[11px] text-[#64748B] flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-[#829B91]">{s.student_code}</span>
                          <span>•</span>
                          <span>{s.class_name}</span>
                          <span>•</span>
                          <span className="text-[#829B91]">{s.category_name}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      {isAlreadyAssigned ? (
                        <Badge variant="secondary" className="text-[10px] bg-slate-200 text-slate-700">
                          Already Assigned
                        </Badge>
                      ) : isSelected ? (
                        <Badge variant="outline" className="text-[10px] border-[#829B91] text-[#829B91]">
                          Selected
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Step 2: Role & Confirmation */}
          <div className="pt-3 border-t border-[#F1F5F9] space-y-3">
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Step 2: Assignment Role & Notes
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Assignment Role
                </label>
                <select
                  value={assignmentType}
                  onChange={(e) => setAssignmentType(e.target.value as StudentAssignmentType)}
                  className="w-full h-9 px-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#334155]"
                >
                  <option value="STUDENT_COORDINATOR">STUDENT_COORDINATOR</option>
                  <option value="CLASS_COORDINATOR">CLASS_COORDINATOR</option>
                  <option value="GENERAL_COORDINATOR">GENERAL_COORDINATOR</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Optional Notes
                </label>
                <Input
                  placeholder="e.g. Lead mentor for cultural items"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="bg-[#F8FAFC] text-xs h-9"
                />
              </div>
            </div>

            <Button
              type="button"
              disabled={selectedStudentIds.length === 0 || isPending}
              onClick={handleAssignStudents}
              className="w-full bg-[#829B91] hover:bg-[#728B81] text-white shadow-sm text-xs h-9"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Confirm Assignment of {selectedStudentIds.length} Student(s)
            </Button>
          </div>
        </div>

        {/* Current Active Roster (5 cols) */}
        <div className="lg:col-span-5 bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Active Mentorship Roster ({activeAssignments.length})
            </h2>
            <Badge variant="secondary" className="text-[10px] bg-[#829B91]/10 text-[#829B91]">
              Live Database
            </Badge>
          </div>

          {activeAssignments.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#94A3B8]">
              No students currently assigned to this teacher.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[480px] overflow-y-auto">
              {activeAssignments.map((assignment) => (
                <div
                  key={assignment.id}
                  className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#1E293B]">{assignment.student_name}</div>
                    <div className="text-[11px] text-[#64748B] flex items-center gap-1.5 mt-0.5">
                      <span className="font-mono text-[#829B91]">{assignment.student_code}</span>
                      <span>•</span>
                      <span>{assignment.class_name}</span>
                    </div>
                    <div className="text-[10px] text-[#94A3B8] mt-1">
                      Role: <span className="font-medium text-[#475569]">{assignment.assignment_type.replace(/_/g, " ")}</span>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveAssignment(assignment.id)}
                    className="h-7 w-7 p-0 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                    title="Remove assignment"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
