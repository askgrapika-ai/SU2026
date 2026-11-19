"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Users,
  Building2,
  GraduationCap,
  School,
  ArrowLeft,
  Edit,
  Phone,
  Mail,
  Calendar,
  User,
  CheckCircle2,
  XCircle,
  Clock,
  Activity,
  Award,
  Layers,
  AlertCircle,
  Tag,
  ExternalLink,
  Plus,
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
import { EmptyState } from "@/components/shared/empty-state";
import { Student, StudentStatus } from "@/types/student";
import {
  getStudentByIdAction,
  toggleStudentStatusAction,
} from "@/lib/students/actions";
import { getRegistrationsAction } from "@/lib/registrations/actions";
import { Registration } from "@/types/registration";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";

export default function StudentProfilePage() {
  const params = useParams();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const idOrCode = params.id as string;

  const [student, setStudent] = useState<Student | null>(null);
  const [studentRegistrations, setStudentRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getStudentByIdAction(idOrCode);
      if (res.success && res.student) {
        setStudent(res.student);
        // Load actual registrations linked to this student
        const regsRes = await getRegistrationsAction({ query: res.student.student_code });
        // Filter strictly to registrations containing this student
        const matchedRegs = regsRes.data.filter((r) =>
          r.students.some((s) => s.student_id === res.student!.id || s.student_code === res.student!.student_code)
        );
        setStudentRegistrations(matchedRegs);
      } else {
        setError(res.error || "Student record not found.");
      }
    } catch {
      setError("An unexpected error occurred while loading student profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [idOrCode]);

  // Toggle Status
  const handleToggleStatus = async () => {
    if (!student) return;
    const nextStatus: StudentStatus =
      student.student_status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const confirmMsg =
      nextStatus === "INACTIVE"
        ? `Are you sure you want to deactivate student "${student.student_name}"? All historical competition and enrollment records will be preserved.`
        : `Activate student "${student.student_name}"?`;

    if (window.confirm(confirmMsg)) {
      startTransition(async () => {
        const res = await toggleStudentStatusAction(student.id, nextStatus);
        if (res.success) {
          showNotice(`Student marked as ${nextStatus}.`);
          loadData();
        } else {
          alert(res.error || "Failed to update student status.");
        }
      });
    }
  };

  // Filter Activity Logs for this Student
  const relatedLogs = student
    ? INITIAL_ACTIVITY_LOGS.filter(
        (l) =>
          l.record_id === student.student_code ||
          l.record_id === student.id ||
          l.description.toLowerCase().includes(student.student_name.toLowerCase())
      )
    : [];

  if (loading) {
    return (
      <div className="py-24">
        <LoadingState label="Loading student profile dossier..." />
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto py-12">
        <EmptyState
          icon={Users}
          title="Student Record Not Found"
          description={error || "The requested student identifier does not match any active record."}
          actionLabel="Return to Students Catalog"
          actionHref="/students"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Page Header */}
      <PageHeader
        title={student.student_name}
        description={`Student Master Dossier • ${student.student_code} • ${student.class_name} (${student.category_name})`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Students", href: "/students" },
          { label: student.student_name },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/students">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>All Students</span>
              </Button>
            </Link>
            <Link href={`/students/${student.id}/edit`}>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <Edit className="h-3.5 w-3.5 text-ink-secondary" />
                <span>Edit Record</span>
              </Button>
            </Link>
            <Button
              variant={student.student_status === "ACTIVE" ? "outline" : "default"}
              size="sm"
              onClick={handleToggleStatus}
              className="text-xs gap-1.5"
            >
              {student.student_status === "ACTIVE" ? (
                <>
                  <XCircle className="h-3.5 w-3.5 text-error" />
                  <span>Deactivate</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  <span>Activate</span>
                </>
              )}
            </Button>
          </div>
        }
      />

      {/* Notice Banner */}
      {notice && (
        <div className="rounded-xl bg-soft-green border border-border p-3 flex items-center justify-between text-xs text-[#315B49] shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#426C5B]" />
            <span>{notice}</span>
          </div>
          <button
            onClick={() => setNotice(null)}
            className="text-xs text-[#426C5B] hover:underline font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* HERO / IDENTITY CARD */}
      <Card className="border-border shadow-card bg-white">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 rounded-2xl bg-soft-green text-[#315B49] flex items-center justify-center shrink-0 font-bold text-xl shadow-xs">
                {student.student_name.charAt(0)}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold text-ink-primary tracking-tight">
                    {student.student_name}
                  </h1>
                  <Badge variant="outline" className="font-mono text-xs font-semibold border-border text-primary bg-[#FAFBF9]">
                    {student.student_code}
                  </Badge>
                  <Badge variant="secondary" className="bg-soft-green text-[#315B49] border-border text-xs gap-1 font-semibold">
                    <Tag className="h-3 w-3" />
                    <span>{student.category_code}: {student.category_name}</span>
                  </Badge>
                  <Badge variant="outline" className="text-xs border-border text-ink-secondary bg-white">
                    {student.class_name} {student.section ? `• Sec: ${student.section}` : ""}
                  </Badge>
                  <StatusBadge status={student.student_status} />
                </div>
                <div className="flex items-center gap-2 text-xs text-ink-secondary">
                  <Building2 className="h-3.5 w-3.5 text-ink-muted" />
                  <Link
                    href={`/institutions/${student.institution_id}`}
                    className="hover:underline hover:text-primary font-medium"
                  >
                    {student.institution_name}
                  </Link>
                  {student.branch_name && (
                    <span className="text-ink-muted">
                      ({student.branch_name})
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-border">
              <Link href={`/students/${student.id}/edit`}>
                <Button size="sm" variant="outline" className="text-xs gap-1.5">
                  <Edit className="h-3.5 w-3.5" />
                  <span>Edit Profile</span>
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SECTION A & B: STUDENT & INSTITUTION DETAILS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* SECTION A: STUDENT DETAILS */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section A: Personal Student Details
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-3.5 text-xs">
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Permanent Student ID</span>
              <span className="col-span-2 font-mono font-semibold text-primary">
                {student.student_code}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Full Name</span>
              <span className="col-span-2 font-semibold text-ink-primary">
                {student.student_name}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Gender</span>
              <span className="col-span-2 text-ink-primary">
                {student.gender || "Not specified"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Date of Birth</span>
              <span className="col-span-2 text-ink-primary">
                {student.date_of_birth
                  ? new Date(student.date_of_birth).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })
                  : "Not provided"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1">
              <span className="text-ink-muted font-medium">Enrolled Date</span>
              <span className="col-span-2 text-ink-secondary">
                {new Date(student.created_at).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* SECTION B: INSTITUTION DETAILS */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section B: Institution & Category
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-3.5 text-xs">
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Institution</span>
              <span className="col-span-2 font-semibold text-ink-primary">
                <Link
                  href={`/institutions/${student.institution_id}`}
                  className="hover:underline hover:text-primary flex items-center gap-1"
                >
                  <span>{student.institution_name}</span>
                  <ExternalLink className="h-2.5 w-2.5 text-ink-muted" />
                </Link>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Campus Branch</span>
              <span className="col-span-2 text-ink-primary">
                {student.branch_name ? (
                  <Badge variant="outline" className="text-[11px] font-normal border-border bg-[#FAFBF9]">
                    {student.branch_name} ({student.branch_code})
                  </Badge>
                ) : (
                  <span className="text-ink-muted">Standalone Single Campus</span>
                )}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Enrolled Grade</span>
              <span className="col-span-2 text-ink-primary font-semibold">
                {student.class_name} {student.section ? `(Section: ${student.section})` : ""}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Festival Category</span>
              <span className="col-span-2 text-primary font-semibold flex items-center gap-1.5">
                <Tag className="h-3 w-3" />
                <span>{student.category_code}: {student.category_name}</span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1">
              <span className="text-ink-muted font-medium">Institution Type</span>
              <span className="col-span-2">
                {student.institution_type === "SCHOOL" ? (
                  <Badge variant="secondary" className="bg-soft-blue text-[#2F5472] border-border text-[11px]">
                    School
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="bg-soft-peach text-[#7A4B3A] border-border text-[11px]">
                    College
                  </Badge>
                )}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SECTION C & D: CONTACTS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* SECTION C: PARENT / GUARDIAN */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section C: Parent / Guardian Information
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-3.5 text-xs">
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Guardian Name</span>
              <span className="col-span-2 font-semibold text-ink-primary">
                {student.parent_guardian_name || "Not specified"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Parent Phone</span>
              <span className="col-span-2 font-mono font-semibold text-ink-primary flex items-center gap-1.5">
                <Phone className="h-3 w-3 text-ink-muted" />
                <span>{student.parent_phone}</span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1">
              <span className="text-ink-muted font-medium">Student Email</span>
              <span className="col-span-2 text-ink-primary flex items-center gap-1.5">
                <Mail className="h-3 w-3 text-ink-muted" />
                <span>{student.email || "Not provided"}</span>
              </span>
            </div>
          </CardContent>
        </Card>

        {/* SECTION D: INSTITUTION CONTACT */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section D: Institutional Verification Contact
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-3.5 text-xs">
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Campus Phone</span>
              <span className="col-span-2 font-mono font-medium text-ink-primary flex items-center gap-1.5">
                <Phone className="h-3 w-3 text-ink-muted" />
                <span>{student.institution_contact_number}</span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1 border-b border-[#F2F4F2]">
              <span className="text-ink-muted font-medium">Verification Status</span>
              <span className="col-span-2 text-success font-medium flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                <span>Confirmed Trust Master Enrollee</span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-1">
              <span className="text-ink-muted font-medium">Multi-Entry ID</span>
              <span className="col-span-2 text-ink-secondary">
                Permanent master student record for all festival competitions.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SECTION E: COMPETITION PARTICIPATION OVERVIEW (Phase 5 Registration Integration) */}
      <Card className="border-border shadow-card bg-white">
        <CardHeader className="pb-3 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" />
              <div>
                <CardTitle className="text-sm font-semibold text-ink-primary">
                  Section E: Competition Participation Overview ({studentRegistrations.length} Competitions)
                </CardTitle>
                <CardDescription className="text-xs text-ink-secondary">
                  Festival competitions entered by this master student record across festival event days.
                </CardDescription>
              </div>
            </div>

            <Link href="/registrations/individual">
              <Button size="sm" variant="outline" className="text-xs gap-1">
                <Plus className="h-3.5 w-3.5" />
                <span>Register for Event</span>
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {studentRegistrations.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Layers className="h-8 w-8 text-ink-muted mx-auto opacity-50" />
              <p className="text-xs font-semibold text-ink-primary">
                No competition registrations found for this student.
              </p>
              <p className="text-[11px] text-ink-muted max-w-md mx-auto">
                Use the Register button to enroll this student into solo or squad competitions.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="w-[140px] text-xs font-semibold text-ink-primary">
                    Registration ID
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Competition
                  </TableHead>
                  <TableHead className="w-[100px] text-xs font-semibold text-ink-primary">
                    Event Day
                  </TableHead>
                  <TableHead className="w-[120px] text-xs font-semibold text-ink-primary">
                    Format
                  </TableHead>
                  <TableHead className="w-[100px] text-xs font-semibold text-ink-primary">
                    Status
                  </TableHead>
                  <TableHead className="w-[80px] text-xs font-semibold text-ink-primary text-right">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {studentRegistrations.map((reg) => (
                  <TableRow key={reg.id} className="text-xs hover:bg-slate-50/80">
                    <TableCell className="font-mono font-semibold text-primary">
                      <Link href={`/registrations/${reg.id}`} className="hover:underline">
                        {reg.registration_code}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <span className="font-semibold text-ink-primary block">
                        {reg.competition_name_english}
                      </span>
                      <span className="text-[11px] text-ink-muted">
                        {reg.competition_name_telugu} ({reg.competition_code})
                      </span>
                    </TableCell>
                    <TableCell className="font-medium text-slate-700">
                      Day {reg.event_day}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">
                        {reg.participation_type === "GROUP" ? "Team Squad" : "Solo / Individual"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {reg.registration_status === "CONFIRMED" ? (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px]">
                          Confirmed
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-rose-50 text-rose-800 border-rose-200 text-[10px]">
                          Cancelled
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/registrations/${reg.id}`}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Details →
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* SECTION F: ACTIVITY HISTORY */}
      <Card className="border-border shadow-card bg-white">
        <CardHeader className="pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <div>
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section F: Audit & Activity History
              </CardTitle>
              <CardDescription className="text-xs text-ink-secondary">
                Administrative events recorded for this master student.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {relatedLogs.length === 0 ? (
            <div className="p-6 text-center text-xs text-ink-muted">
              No recent audit activity recorded for this student.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAFBF9]">
                  <TableHead className="w-[140px] text-xs font-semibold text-ink-primary">
                    Timestamp
                  </TableHead>
                  <TableHead className="w-[160px] text-xs font-semibold text-ink-primary">
                    Actor
                  </TableHead>
                  <TableHead className="w-[140px] text-xs font-semibold text-ink-primary">
                    Action
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-ink-primary">
                    Description
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {relatedLogs.map((log) => (
                  <TableRow key={log.id} className="text-xs">
                    <TableCell className="text-ink-secondary flex items-center gap-1.5 font-mono text-[11px]">
                      <Clock className="h-3 w-3 text-ink-muted" />
                      <span>{new Date(log.created_at).toLocaleString("en-IN")}</span>
                    </TableCell>
                    <TableCell className="font-medium text-ink-primary">
                      {log.user_name}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-[11px] bg-soft-green text-[#315B49] border-border">
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-ink-secondary">
                      {log.description}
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
