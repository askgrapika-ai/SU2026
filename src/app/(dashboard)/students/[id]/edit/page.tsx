"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Users,
  Building2,
  GraduationCap,
  School,
  ArrowLeft,
  Save,
  AlertTriangle,
  Lock,
  Phone,
  Mail,
  Calendar,
  User,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LoadingState } from "@/components/shared/loading-state";
import { EmptyState } from "@/components/shared/empty-state";
import { Student, ClassGrade, StudentCategory } from "@/types/student";
import { InstitutionType } from "@/types/institution";
import {
  getStudentByIdAction,
  updateStudentAction,
  getClassesAction,
  getCategoriesAction,
} from "@/lib/students/actions";
import { INITIAL_INSTITUTIONS, INITIAL_BRANCHES } from "@/lib/institutions/store";

export default function EditStudentPage() {
  const params = useParams();
  const router = useRouter();
  const idOrCode = params.id as string;

  const [student, setStudent] = useState<Student | null>(null);
  const [classes, setClasses] = useState<ClassGrade[]>([]);
  const [categories, setCategories] = useState<StudentCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<"Male" | "Female" | "Other" | "">("");
  const [institutionId, setInstitutionId] = useState("");
  const [branchId, setBranchId] = useState("NONE");
  const [classId, setClassId] = useState("");
  const [section, setSection] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [institutionContact, setInstitutionContact] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        const [cats, cls, stuRes] = await Promise.all([
          getCategoriesAction(),
          getClassesAction(),
          getStudentByIdAction(idOrCode),
        ]);

        setCategories(cats);
        setClasses(cls);

        if (stuRes.success && stuRes.student) {
          const s = stuRes.student;
          setStudent(s);
          setName(s.student_name);
          setDateOfBirth(s.date_of_birth || "");
          setGender(s.gender || "");
          setInstitutionId(s.institution_id);
          setBranchId(s.branch_id || "NONE");
          setClassId(s.class_id);
          setSection(s.section || "");
          setGuardianName(s.parent_guardian_name || "");
          setParentPhone(s.parent_phone);
          setInstitutionContact(s.institution_contact_number || "");
          setEmail(s.email || "");
        } else {
          setError(stuRes.error || "Student record not found.");
        }
      } catch {
        setError("Error loading student details.");
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [idOrCode]);

  // Institution & Branches logic
  const selectedInstitution = INITIAL_INSTITUTIONS.find((i) => i.id === institutionId);
  const currentInstitutionType = selectedInstitution ? selectedInstitution.institution_type : "SCHOOL";

  const availableBranches = selectedInstitution
    ? INITIAL_BRANCHES.filter(
        (b) => b.institution_id === selectedInstitution.id && b.branch_status === "ACTIVE"
      )
    : [];

  const availableClasses = classes.filter(
    (c) => c.institution_type === currentInstitutionType && c.is_active
  );

  // Automatically Recalculate Category
  const selectedClass = classes.find((c) => c.id === classId);
  const determinedCategory = selectedClass
    ? categories.find((cat) => cat.id === selectedClass.category_id)
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setSaving(true);
    setError(null);

    try {
      const res = await updateStudentAction(student.id, {
        student_name: name,
        date_of_birth: dateOfBirth || null,
        gender: gender ? (gender as "Male" | "Female" | "Other") : null,
        institution_id: institutionId,
        branch_id: branchId === "NONE" ? null : branchId,
        class_id: classId,
        section: section || null,
        parent_guardian_name: guardianName || null,
        parent_phone: parentPhone,
        institution_contact_number: institutionContact,
        email: email || null,
      });

      if (res.success) {
        router.push(`/students/${student.id}`);
      } else {
        setError(res.error || "Failed to update student record.");
        setSaving(false);
      }
    } catch {
      setError("An unexpected server error occurred.");
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24">
        <LoadingState label="Loading student record for editing..." />
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto py-12">
        <EmptyState
          icon={Users}
          title="Cannot Edit Record"
          description={error || "Student record could not be loaded."}
          actionLabel="Return to Students Catalog"
          actionHref="/students"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      <PageHeader
        title={`Edit Student: ${student.student_name}`}
        description={`Modify information for ${student.student_code}. Student ID is permanently immutable.`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Students", href: "/students" },
          { label: student.student_name, href: `/students/${student.id}` },
          { label: "Edit" },
        ]}
        actions={
          <Link href={`/students/${student.id}`}>
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Profile</span>
            </Button>
          </Link>
        }
      />

      {error && (
        <div className="rounded-xl bg-[#FDF3F2] border border-[#EAC4C1] p-4 text-xs text-[#9B2C2C] flex items-start gap-2.5 shadow-xs">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#C53030]" />
          <div>
            <span className="font-semibold block">Update Error</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Immutable Data Banner */}
      <div className="rounded-xl bg-[#FAFBF9] border border-border p-4 text-xs text-ink-secondary flex items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-soft-green text-[#315B49] flex items-center justify-center shrink-0">
            <Lock className="h-4 w-4" />
          </div>
          <div>
            <span className="text-ink-primary font-semibold block">
              Immutable Identifier: {student.student_code}
            </span>
            <span className="text-[11px] text-ink-muted">
              Student ID and creation timestamp ({new Date(student.created_at).toLocaleDateString()}) are permanent. Category automatically adjusts if grade is modified.
            </span>
          </div>
        </div>
        <Badge variant="outline" className="font-mono text-xs border-border bg-white text-primary">
          {student.student_code}
        </Badge>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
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
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary">
                  Student Full Name *
                </label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Gender
                </label>
                <Select
                  value={gender}
                  onValueChange={(val) => setGender(val as typeof gender)}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Date of Birth
                </label>
                <Input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Student Email
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SECTION B: INSTITUTION & CLASS */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section B: Institution, Branch & Grade
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary">
                  Institution *
                </label>
                <Select
                  value={institutionId}
                  onValueChange={(val) => {
                    setInstitutionId(val);
                    setBranchId("NONE");
                  }}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INITIAL_INSTITUTIONS.filter((i) => i.institution_status === "ACTIVE").map((i) => (
                      <SelectItem key={i.id} value={i.id}>
                        {i.institution_name} ({i.institution_type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Campus Branch
                </label>
                <Select
                  value={branchId}
                  onValueChange={setBranchId}
                  disabled={availableBranches.length === 0}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">
                      {availableBranches.length === 0
                        ? "Standalone (No Branches)"
                        : "Main Campus (No specific branch)"}
                    </SelectItem>
                    {availableBranches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.branch_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary">
                  Class / Grade Level *
                </label>
                <Select
                  value={classId}
                  onValueChange={setClassId}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableClasses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.class_name} ({c.category_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Section
                </label>
                <Input
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            {/* Recalculated Category Display */}
            {determinedCategory && (
              <div className="rounded-xl bg-[#F4F7F5] border border-[#D5E2D9] p-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-ink-primary">
                    Automatically Recalculated Category:
                  </span>
                  <Badge className="bg-primary text-white text-[11px]">
                    {determinedCategory.category_code}: {determinedCategory.category_name}
                  </Badge>
                </div>
                <span className="text-[11px] text-ink-muted">
                  Range: {determinedCategory.eligible_classes_desc}
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* SECTION C & D: CONTACTS */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section C & D: Contact Information
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Parent / Guardian Name
                </label>
                <Input
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary">
                  Parent Phone Number *
                </label>
                <Input
                  required
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  className="text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary">
                  Institution Contact Number *
                </label>
                <Input
                  required
                  value={institutionContact}
                  onChange={(e) => setInstitutionContact(e.target.value)}
                  className="text-xs font-mono"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit Actions */}
        <div className="flex items-center justify-between pt-2">
          <Link href={`/students/${student.id}`}>
            <Button type="button" variant="outline" size="sm" className="text-xs">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            size="sm"
            disabled={saving}
            className="gap-1.5 text-xs shadow-xs"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? "Saving Changes..." : "Commit Student Updates"}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
