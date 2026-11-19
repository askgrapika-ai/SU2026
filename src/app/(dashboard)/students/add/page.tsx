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
  User,
  ShieldAlert,
  GitBranch,
  Tag,
  ExternalLink,
  Plus,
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
import { getInstitutionsAction } from "@/lib/institutions/actions";

export default function AddStudentPage() {
  const router = useRouter();

  // Reference Data
  const [classes, setClasses] = useState<ClassGrade[]>([]);
  const [categories, setCategories] = useState<StudentCategory[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);

  // Section A: Student Information
  const [studentName, setStudentName] = useState("");
  const [gender, setGender] = useState<"Male" | "Female" | "Other" | "">("");

  // Section B: Institution Information
  const [institutionId, setInstitutionId] = useState("");
  const [isOtherInstitution, setIsOtherInstitution] = useState(false);
  const [customInstitutionName, setCustomInstitutionName] = useState("");
  const [customBranchName, setCustomBranchName] = useState("");
  const [classId, setClassId] = useState("");
  const [section, setSection] = useState("");

  // Section C: Contact Information (Simplified: Number, Name, Relation)
  const [contactNumber, setContactNumber] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactRelation, setContactRelation] = useState("Father");

  // Form State
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<{
    hasWarning: boolean;
    existingStudent?: Student;
    message?: string;
  } | null>(null);

  // Load Reference Data
  useEffect(() => {
    async function initData() {
      const [allCat, allClasses, instRes] = await Promise.all([
        getCategoriesAction(),
        getClassesAction(),
        getInstitutionsAction({ limit: 100 }),
      ]);
      setCategories(allCat);
      setClasses(allClasses);
      setInstitutions(instRes.institutions);

      if (allClasses.length > 0) {
        setClassId(allClasses[0].id);
      }
      if (instRes.institutions.length > 0) {
        setInstitutionId(instRes.institutions[0].id);
      }
    }
    initData();
  }, []);

  // Determine Category automatically from selected class
  const selectedClass = classes.find((c) => c.id === classId);
  const determinedCategory = selectedClass
    ? categories.find((cat) => cat.id === selectedClass.category_id)
    : null;

  // Soft Duplicate Check
  const handleCheckDuplicates = async () => {
    if (!studentName.trim() || !contactNumber.trim() || (!institutionId && !customInstitutionName) || !classId) return;

    try {
      const res = await checkDuplicateStudentAction(
        studentName,
        institutionId || "other",
        classId,
        contactNumber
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

    if (!studentName.trim()) {
      setErrorMessage("Student name is required.");
      return;
    }
    if (isOtherInstitution && !customInstitutionName.trim()) {
      setErrorMessage("Please enter the school or college name.");
      return;
    }
    if (!classId) {
      setErrorMessage("Please select a class.");
      return;
    }
    if (!contactNumber.trim()) {
      setErrorMessage("Contact phone number is required.");
      return;
    }

    setLoading(true);

    try {
      const res = await createStudentAction({
        student_name: studentName.trim(),
        institution_id: isOtherInstitution ? "OTHER" : institutionId,
        custom_institution_name: isOtherInstitution ? customInstitutionName.trim() : null,
        custom_branch_name: isOtherInstitution ? customBranchName.trim() : null,
        class_id: classId,
        section: section?.trim() || null,
        parent_phone: contactNumber.trim(),
        contact_name: contactName?.trim() || null,
        contact_relation: contactRelation?.trim() || "Parent",
        gender: gender ? (gender as "Male" | "Female" | "Other") : undefined,
        student_status: "ACTIVE",
      });

      if (!res.success || !res.student) {
        setErrorMessage(res.error || "Failed to create student record.");
        setLoading(false);
      } else {
        router.push("/students");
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
            <Button variant="outline" size="sm" className="gap-1.5 text-xs font-bold text-slate-700">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Catalog</span>
            </Button>
          </Link>
        }
      />

      {/* Error Alert */}
      {errorMessage && (
        <div className="rounded-xl bg-red-50 border-2 border-red-300 p-4 text-xs text-red-900 flex items-start gap-2.5 shadow-xs font-bold">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
          <div>
            <span className="block font-black">Enrollment Error</span>
            <span>{errorMessage}</span>
          </div>
        </div>
      )}

      {/* Soft Duplicate Warning Banner */}
      {duplicateWarning && duplicateWarning.hasWarning && (
        <div className="rounded-xl bg-amber-50 border-2 border-amber-300 p-4 text-xs text-amber-950 flex items-start justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <div className="space-y-1">
              <span className="font-extrabold block text-sm">
                Possible Duplicate Match Detected
              </span>
              <p className="leading-relaxed font-semibold">{duplicateWarning.message}</p>
              {duplicateWarning.existingStudent && (
                <div className="pt-1 flex items-center gap-3">
                  <Link
                    href={`/students/${duplicateWarning.existingStudent.id}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 font-extrabold text-orange-800 underline"
                  >
                    <span>Inspect Existing Profile ({duplicateWarning.existingStudent.student_code})</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDuplicateWarning(null)}
            className="text-xs text-amber-900 hover:underline font-bold shrink-0 ml-2 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION A: STUDENT DETAILS */}
        <Card className="border-2 border-slate-300 shadow-xs bg-white">
          <CardHeader className="pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-orange-700" />
              <CardTitle className="text-sm font-extrabold text-slate-900">
                Section A: Participant Student Details
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <span>Student Full Name</span>
                  <span className="text-red-600">*</span>
                </label>
                <Input
                  required
                  placeholder="e.g. Chanakya Akondi, K. Sai Vasanth..."
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  onBlur={handleCheckDuplicates}
                  className="text-sm font-bold border-2 border-slate-300 focus:border-orange-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  Gender (Optional)
                </label>
                <Select
                  value={gender}
                  onValueChange={(val) => setGender(val as typeof gender)}
                >
                  <SelectTrigger className="text-xs h-9 border-2 border-slate-300">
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
          </CardContent>
        </Card>

        {/* SECTION B: INSTITUTION & CLASS */}
        <Card className="border-2 border-slate-300 shadow-xs bg-white">
          <CardHeader className="pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-orange-700" />
              <CardTitle className="text-sm font-extrabold text-slate-900">
                Section B: School / College & Class
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-800 block">
                Select School / College *
              </label>
              <select
                value={isOtherInstitution ? "OTHER" : institutionId}
                onChange={(e) => {
                  if (e.target.value === "OTHER") {
                    setIsOtherInstitution(true);
                  } else {
                    setIsOtherInstitution(false);
                    setInstitutionId(e.target.value);
                  }
                }}
                className="w-full px-3 py-2.5 bg-white border-2 border-slate-400 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-orange-600"
              >
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.institution_name} ({inst.city})
                  </option>
                ))}
                <option value="OTHER" className="font-extrabold text-orange-800">
                  ➕ Other (Type School / College Name)
                </option>
              </select>

              {isOtherInstitution && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-amber-50 rounded-xl border border-amber-300">
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1">
                      School / College Name *
                    </label>
                    <Input
                      required
                      placeholder="e.g. Sri Chaitanya Techno School"
                      value={customInstitutionName}
                      onChange={(e) => setCustomInstitutionName(e.target.value)}
                      className="text-xs bg-white border-2 border-slate-300 font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1">
                      Branch / Campus Name (Optional)
                    </label>
                    <Input
                      placeholder="e.g. MVP Colony Campus"
                      value={customBranchName}
                      onChange={(e) => setCustomBranchName(e.target.value)}
                      className="text-xs bg-white border-2 border-slate-300 font-bold"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {/* Class Dropdown */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">
                  Class * (Auto-assigns Category)
                </label>
                <select
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border-2 border-slate-400 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-orange-600"
                  required
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.class_name} ({cls.category_name})
                    </option>
                  ))}
                </select>
              </div>

              {/* Section */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">
                  Section (Optional)
                </label>
                <Input
                  placeholder="e.g. A, B, Rose, Diamond..."
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="text-xs border-2 border-slate-300 font-semibold"
                />
              </div>
            </div>

            {/* Derived Category Badge */}
            {determinedCategory && (
              <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-orange-700" />
                  <span className="font-semibold text-slate-700">Official Festival Category:</span>
                  <strong className="text-orange-950 font-black">{determinedCategory.category_name}</strong>
                </div>
                <span className="text-[11px] text-slate-500 font-medium">{determinedCategory.eligible_classes_desc}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* SECTION C: CONTACT INFORMATION (Simplified) */}
        <Card className="border-2 border-slate-300 shadow-xs bg-white">
          <CardHeader className="pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-orange-700" />
              <CardTitle className="text-sm font-extrabold text-slate-900">
                Section C: Contact Information
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-slate-600 font-semibold">
              Primary mobile number and contact details for calling and emergency stage coordination.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <span>Contact Mobile Number</span>
                  <span className="text-red-600">*</span>
                </label>
                <Input
                  required
                  type="tel"
                  placeholder="e.g. 9100604935"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  className="text-sm font-bold border-2 border-slate-300 focus:border-orange-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  Contact Person Name
                </label>
                <Input
                  placeholder="e.g. S. V. Murthy"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="text-xs border-2 border-slate-300 font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  Relation (Text)
                </label>
                <Input
                  placeholder="e.g. Father, Mother, Teacher, Escort"
                  value={contactRelation}
                  onChange={(e) => setContactRelation(e.target.value)}
                  className="text-xs border-2 border-slate-300 font-semibold"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href="/students">
            <Button type="button" variant="outline" size="sm" className="font-bold text-slate-700">
              Cancel
            </Button>
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 bg-orange-700 hover:bg-orange-800 text-white rounded-xl font-extrabold text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? "Enrolling Student..." : "Save Student Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
