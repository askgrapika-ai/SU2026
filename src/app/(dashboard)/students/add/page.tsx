"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Users,
  Building2,
  GraduationCap,
  School,
  ArrowLeft,
  Save,
  AlertTriangle,
  CheckCircle2,
  Phone,
  Mail,
  Calendar,
  User,
  ShieldAlert,
  GitBranch,
  Tag,
  ExternalLink,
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
import { Institution, InstitutionBranch, InstitutionType } from "@/types/institution";
import { ClassGrade, StudentCategory, Student } from "@/types/student";
import {
  createStudentAction,
  checkDuplicateStudentAction,
  getClassesAction,
  getCategoriesAction,
} from "@/lib/students/actions";
import { INITIAL_INSTITUTIONS, INITIAL_BRANCHES } from "@/lib/institutions/store";

export default function AddStudentPage() {
  const router = useRouter();

  // Reference Data
  const [classes, setClasses] = useState<ClassGrade[]>([]);
  const [categories, setCategories] = useState<StudentCategory[]>([]);

  // Section A: Student Information
  const [studentName, setStudentName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<"Male" | "Female" | "Other" | "">("");

  // Section B: Institution Information
  const [institutionType, setInstitutionType] = useState<InstitutionType>("SCHOOL");
  const [institutionId, setInstitutionId] = useState("");
  const [branchId, setBranchId] = useState<string>("NONE");
  const [classId, setClassId] = useState("");
  const [section, setSection] = useState("");

  // Section C: Parent Information
  const [guardianName, setGuardianName] = useState("");
  const [parentPhone, setParentPhone] = useState("");

  // Section D: Institution Contact
  const [institutionContact, setInstitutionContact] = useState("");

  // Section E: Additional Information
  const [email, setEmail] = useState("");

  // Form State
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<{
    hasWarning: boolean;
    existingStudent?: Student;
    message?: string;
  } | null>(null);

  // Load Classes and Categories
  useEffect(() => {
    async function initData() {
      const allCat = await getCategoriesAction();
      setCategories(allCat);
      const allClasses = await getClassesAction();
      setClasses(allClasses);
    }
    initData();
  }, []);

  // Filter Institutions by selected Type
  const availableInstitutions = INITIAL_INSTITUTIONS.filter(
    (i) => i.institution_type === institutionType && i.institution_status === "ACTIVE"
  );

  // Auto-select first institution if none selected or type changes
  useEffect(() => {
    if (availableInstitutions.length > 0) {
      const currentValid = availableInstitutions.some((i) => i.id === institutionId);
      if (!currentValid) {
        const first = availableInstitutions[0];
        setInstitutionId(first.id);
        setBranchId("NONE");
        setInstitutionContact(first.contact_number);
      }
    } else {
      setInstitutionId("");
      setBranchId("NONE");
      setInstitutionContact("");
    }
  }, [institutionType]);

  // Load Branches of selected Institution
  const selectedInstitution = INITIAL_INSTITUTIONS.find((i) => i.id === institutionId);
  const availableBranches = selectedInstitution
    ? INITIAL_BRANCHES.filter(
        (b) => b.institution_id === selectedInstitution.id && b.branch_status === "ACTIVE"
      )
    : [];

  // Update contact when branch changes
  const handleBranchSelect = (val: string) => {
    setBranchId(val);
    if (val !== "NONE") {
      const branch = availableBranches.find((b) => b.id === val);
      if (branch && branch.contact_number) {
        setInstitutionContact(branch.contact_number);
      }
    } else if (selectedInstitution) {
      setInstitutionContact(selectedInstitution.contact_number);
    }
  };

  // Filter Classes by Institution Type
  const availableClasses = classes.filter(
    (c) => c.institution_type === institutionType && c.is_active
  );

  // Auto-select first compatible class if current class is invalid for type
  useEffect(() => {
    if (availableClasses.length > 0) {
      const isClassValid = availableClasses.some((c) => c.id === classId);
      if (!isClassValid) {
        setClassId(availableClasses[0].id);
      }
    }
  }, [institutionType, availableClasses, classId]);

  // Determine Category automatically from selected class
  const selectedClass = classes.find((c) => c.id === classId);
  const determinedCategory = selectedClass
    ? categories.find((cat) => cat.id === selectedClass.category_id)
    : null;

  // Soft Duplicate Check on Name / Parent Phone Blur
  const handleCheckDuplicates = async () => {
    if (!studentName.trim() || !parentPhone.trim() || !institutionId || !classId) return;

    try {
      const res = await checkDuplicateStudentAction(
        studentName,
        institutionId,
        classId,
        parentPhone
      );
      if (res.hasWarning) {
        setDuplicateWarning(res);
      } else {
        setDuplicateWarning(null);
      }
    } catch {
      // Ignore background check failure
    }
  };

  // Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const res = await createStudentAction({
        student_name: studentName,
        institution_id: institutionId,
        branch_id: branchId === "NONE" ? null : branchId,
        class_id: classId,
        section,
        parent_guardian_name: guardianName,
        parent_phone: parentPhone,
        institution_contact_number: institutionContact,
        email,
        date_of_birth: dateOfBirth || undefined,
        gender: gender ? (gender as "Male" | "Female" | "Other") : undefined,
        student_status: "ACTIVE",
      });

      if (!res.success || !res.student) {
        setErrorMessage(res.error || "Failed to create student record.");
        setLoading(false);
      } else {
        router.push(`/students/${res.student.id}`);
      }
    } catch {
      setErrorMessage("An unexpected server error occurred. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      {/* Page Header */}
      <PageHeader
        title="Register New Student"
        description="Enroll a student master record with permanent Student ID and automatic category mapping."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Students", href: "/students" },
          { label: "Add Student" },
        ]}
        actions={
          <Link href="/students">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Catalog</span>
            </Button>
          </Link>
        }
      />

      {/* Error Alert */}
      {errorMessage && (
        <div className="rounded-xl bg-[#FDF3F2] border border-[#EAC4C1] p-4 text-xs text-[#9B2C2C] flex items-start gap-2.5 shadow-xs">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#C53030]" />
          <div>
            <span className="font-semibold block">Enrollment Error</span>
            <span>{errorMessage}</span>
          </div>
        </div>
      )}

      {/* Soft Duplicate Warning Banner */}
      {duplicateWarning && duplicateWarning.hasWarning && (
        <div className="rounded-xl bg-[#FEF8EC] border border-[#F6E0B5] p-4 text-xs text-[#8F5A0A] flex items-start justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#D6A66C]" />
            <div className="space-y-1">
              <span className="font-semibold block text-sm">
                Possible Duplicate Match Detected
              </span>
              <p className="leading-relaxed">{duplicateWarning.message}</p>
              {duplicateWarning.existingStudent && (
                <div className="pt-1 flex items-center gap-3">
                  <Link
                    href={`/students/${duplicateWarning.existingStudent.id}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 font-semibold text-primary underline"
                  >
                    <span>Inspect Existing Profile ({duplicateWarning.existingStudent.student_code})</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  <span className="text-[11px] text-[#A66D14]">
                    • If this is a sibling or different student, you may safely continue.
                  </span>
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDuplicateWarning(null)}
            className="text-xs text-[#A66D14] hover:underline font-medium shrink-0 ml-2"
          >
            Dismiss
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION A: STUDENT INFORMATION */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section A: Personal Student Details
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-ink-secondary">
              Basic identity information for the festival participant.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Student Name */}
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary flex items-center gap-1">
                  <span>Student Full Name</span>
                  <span className="text-error">*</span>
                </label>
                <Input
                  required
                  placeholder="e.g. A. Sai Vasanth, K. Deepthi, M. Rohit Kumar..."
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  onBlur={handleCheckDuplicates}
                  className="text-xs"
                />
              </div>

              {/* Gender */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Gender (Optional)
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
              {/* Date of Birth */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-ink-muted" />
                  <span>Date of Birth (Optional)</span>
                </label>
                <Input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary flex items-center gap-1">
                  <Mail className="h-3 w-3 text-ink-muted" />
                  <span>Student Email Address (Optional)</span>
                </label>
                <Input
                  type="email"
                  placeholder="e.g. student@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SECTION B: INSTITUTION & CLASS SELECTION */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section B: Institution, Campus Branch & Class Enrollment
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-ink-secondary">
              Select participating institution, optional branch campus, and class grade.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            {/* Institution Type Selector */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-[#FAFBF9]">
              <div>
                <span className="text-xs font-semibold text-ink-primary block">
                  Institution Classification
                </span>
                <span className="text-[11px] text-ink-muted">
                  Switches available institutions and filters compatible class grades.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInstitutionType("SCHOOL")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    institutionType === "SCHOOL"
                      ? "bg-primary text-white shadow-xs"
                      : "bg-white text-ink-secondary border border-border hover:bg-[#F0F2F0]"
                  }`}
                >
                  <School className="h-3.5 w-3.5" />
                  <span>School</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInstitutionType("COLLEGE")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    institutionType === "COLLEGE"
                      ? "bg-primary text-white shadow-xs"
                      : "bg-white text-ink-secondary border border-border hover:bg-[#F0F2F0]"
                  }`}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>College</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Institution Select */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary flex items-center gap-1">
                  <span>Participating Institution</span>
                  <span className="text-error">*</span>
                </label>
                <Select
                  value={institutionId}
                  onValueChange={(val) => {
                    setInstitutionId(val);
                    setBranchId("NONE");
                    const inst = INITIAL_INSTITUTIONS.find((i) => i.id === val);
                    if (inst) setInstitutionContact(inst.contact_number);
                  }}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="Select Institution" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableInstitutions.map((i) => (
                      <SelectItem key={i.id} value={i.id}>
                        {i.institution_name} ({i.city})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Branch Select */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary flex items-center justify-between">
                  <span>Campus Branch Location</span>
                  {availableBranches.length > 0 && (
                    <span className="text-[10px] text-primary font-medium">
                      {availableBranches.length} branches available
                    </span>
                  )}
                </label>
                <Select
                  value={branchId}
                  onValueChange={handleBranchSelect}
                  disabled={availableBranches.length === 0}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder={availableBranches.length === 0 ? "Standalone (No Branches)" : "Select Branch"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">
                      {availableBranches.length === 0
                        ? "Standalone Single Campus"
                        : "Main / Central Campus (No specific branch)"}
                    </SelectItem>
                    {availableBranches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.branch_name} ({b.city})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Class Select */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary flex items-center gap-1">
                  <span>Class / Grade Level</span>
                  <span className="text-error">*</span>
                </label>
                <Select
                  value={classId}
                  onValueChange={(val) => {
                    setClassId(val);
                  }}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="Select Class Grade" />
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

              {/* Section */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Class Section (Optional)
                </label>
                <Input
                  placeholder="e.g. A, B, Lotus, MPC, BiPC..."
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            {/* AUTOMATIC CATEGORY IDENTIFICATION BANNER */}
            {determinedCategory && (
              <div className="rounded-xl bg-[#F4F7F5] border border-[#D5E2D9] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-soft-green text-[#315B49] flex items-center justify-center shrink-0">
                    <Tag className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                        Automatically Identified Category:
                      </span>
                      <Badge className="bg-primary text-white text-xs font-semibold">
                        {determinedCategory.category_code}
                      </Badge>
                    </div>
                    <span className="text-sm font-bold text-ink-primary block mt-0.5">
                      {determinedCategory.category_name}
                    </span>
                  </div>
                </div>
                <div className="text-right text-[11px] text-ink-secondary font-medium sm:max-w-xs">
                  <span>Eligible Grade Range: {determinedCategory.eligible_classes_desc}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* SECTION C: PARENT / GUARDIAN INFORMATION */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section C: Parent / Guardian Contact Details
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-ink-secondary">
              Essential emergency and verification phone number for student entry.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Parent / Guardian Name (Optional)
                </label>
                <Input
                  placeholder="e.g. A. Srinivasa Rao"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary flex items-center gap-1">
                  <span>Parent Phone Number</span>
                  <span className="text-error">*</span>
                </label>
                <Input
                  required
                  placeholder="e.g. 9848122334"
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  onBlur={handleCheckDuplicates}
                  className="text-xs font-mono"
                />
                <span className="text-[11px] text-ink-muted">
                  Stored as string. Multiple siblings can legitimately share the same phone number.
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SECTION D: INSTITUTION CONTACT */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section D: Institutional Emergency Contact
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-ink-secondary">
              Auto-defaulted from the selected institution or branch master record.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            <div className="space-y-1.5 max-w-sm">
              <label className="text-xs font-semibold text-ink-primary flex items-center gap-1">
                <span>Institution Contact Number</span>
                <span className="text-error">*</span>
              </label>
              <Input
                required
                value={institutionContact}
                onChange={(e) => setInstitutionContact(e.target.value)}
                className="text-xs font-mono"
              />
              <span className="text-[11px] text-ink-muted">
                Pre-populated from institution or branch records; editable if needed.
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Form Actions */}
        <div className="flex items-center justify-between pt-2">
          <Link href="/students">
            <Button type="button" variant="outline" size="sm" className="text-xs">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            size="sm"
            disabled={loading}
            className="gap-1.5 text-xs shadow-xs"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{loading ? "Registering Student..." : "Save & Generate Student ID"}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
