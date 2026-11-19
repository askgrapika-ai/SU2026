"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  GraduationCap,
  ArrowLeft,
  Building2,
  Phone,
  Mail,
  FileText,
  User,
  AlertCircle,
  Save,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { INITIAL_INSTITUTIONS, INITIAL_BRANCHES } from "@/lib/institutions/store";
import { getTeacherByIdAction, updateTeacherAction } from "@/lib/teachers/actions";
import { Teacher, TeacherStatus } from "@/types/teacher";

export default function EditTeacherPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [teacher, setTeacher] = useState<Teacher | null>(null);

  // Form State
  const [teacherName, setTeacherName] = useState("");
  const [designation, setDesignation] = useState("");
  const [department, setDepartment] = useState("");
  const [selectedInstitutionId, setSelectedInstitutionId] = useState("");
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [alternateContactNumber, setAlternateContactNumber] = useState("");
  const [email, setEmail] = useState("");
  const [teacherStatus, setTeacherStatus] = useState<TeacherStatus>("ACTIVE");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      const res = await getTeacherByIdAction(id);
      if (res.success && "teacher" in res && res.teacher) {
        const t = res.teacher;
        setTeacher(t);
        setTeacherName(t.teacher_name);
        setDesignation(t.designation);
        setDepartment(t.department || "");
        setSelectedInstitutionId(t.institution_id);
        setSelectedBranchId(t.branch_id || "");
        setContactNumber(t.contact_number);
        setAlternateContactNumber(t.alternate_contact_number || "");
        setEmail(t.email || "");
        setTeacherStatus(t.teacher_status);
        setNotes(t.notes || "");
      } else {
        setErrorMessage(res.error || "Teacher profile not found.");
      }
      setIsLoading(false);
    }
    if (id) loadData();
  }, [id]);

  const availableBranches = INITIAL_BRANCHES.filter(
    (b) => b.institution_id === selectedInstitutionId
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!teacherName.trim()) {
      setErrorMessage("Teacher Name is required.");
      return;
    }
    if (!designation.trim()) {
      setErrorMessage("Designation is required.");
      return;
    }
    if (!contactNumber.trim()) {
      setErrorMessage("Primary Contact Number is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await updateTeacherAction(id, {
        teacher_name: teacherName.trim(),
        designation: designation.trim(),
        department: department.trim() || null,
        institution_id: selectedInstitutionId,
        branch_id: selectedBranchId || null,
        contact_number: contactNumber.trim(),
        alternate_contact_number: alternateContactNumber.trim() || null,
        email: email.trim() || null,
        teacher_status: teacherStatus,
        notes: notes.trim() || null,
      });

      if (res.success) {
        router.push(`/teachers/${id}`);
      } else {
        setErrorMessage(res.error || "Failed to update teacher profile.");
        setIsSubmitting(false);
      }
    } catch (err: any) {
      setErrorMessage(err.message || "An error occurred.");
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-sm text-[#64748B]">
        <div className="w-5 h-5 border-2 border-[#829B91] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        Loading teacher data...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-3">
          <Link href={`/teachers/${id}`}>
            <Button variant="ghost" size="sm" className="h-9 w-9 p-0 text-[#64748B]">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#829B91]">
                Edit Faculty Profile
              </span>
              <Badge variant="outline" className="border-[#829B91] text-[#829B91] bg-[#829B91]/10 text-[11px] font-mono flex items-center gap-1">
                <Lock className="h-3 w-3" />
                {teacher?.teacher_code} (Immutable)
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1E293B]">
              Edit: {teacher?.teacher_name}
            </h1>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-rose-600 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION A: BASIC INFORMATION */}
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#F1F5F9]">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-[#829B91]" />
              <h2 className="text-base font-semibold text-[#1E293B]">
                Section A: Basic Information
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-[#475569]">Status:</label>
              <select
                value={teacherStatus}
                onChange={(e) => setTeacherStatus(e.target.value as TeacherStatus)}
                className="h-8 px-2 rounded border border-[#E2E8F0] text-xs font-medium bg-[#F8FAFC]"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Teacher Full Name <span className="text-rose-500">*</span>
              </label>
              <Input
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                required
                className="bg-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Designation / Role <span className="text-rose-500">*</span>
              </label>
              <Input
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                required
                className="bg-[#F8FAFC]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Department / Faculty Division (Optional)
              </label>
              <Input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="bg-[#F8FAFC]"
              />
            </div>
          </div>
        </div>

        {/* SECTION B: INSTITUTION INFORMATION */}
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#F1F5F9]">
            <Building2 className="h-5 w-5 text-[#829B91]" />
            <h2 className="text-base font-semibold text-[#1E293B]">
              Section B: Institution Affiliation
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Select Institution <span className="text-rose-500">*</span>
              </label>
              <select
                value={selectedInstitutionId}
                onChange={(e) => {
                  setSelectedInstitutionId(e.target.value);
                  setSelectedBranchId("");
                }}
                required
                className="w-full h-10 px-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#829B91]"
              >
                {INITIAL_INSTITUTIONS.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.institution_code} • {inst.institution_name} ({inst.institution_type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Select Branch (Optional)
              </label>
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#829B91]"
              >
                <option value="">-- Main Campus (Institution-Wide) --</option>
                {availableBranches.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.branch_code} • {br.branch_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* SECTION C: CONTACT INFORMATION */}
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#F1F5F9]">
            <Phone className="h-5 w-5 text-[#829B91]" />
            <h2 className="text-base font-semibold text-[#1E293B]">
              Section C: Contact Information
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Primary Phone Number <span className="text-rose-500">*</span>
              </label>
              <Input
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                required
                className="bg-[#F8FAFC] font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Alternate Phone Number
              </label>
              <Input
                value={alternateContactNumber}
                onChange={(e) => setAlternateContactNumber(e.target.value)}
                className="bg-[#F8FAFC] font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Email Address
              </label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-[#F8FAFC] text-sm"
              />
            </div>
          </div>
        </div>

        {/* SECTION D: NOTES */}
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#F1F5F9]">
            <FileText className="h-5 w-5 text-[#829B91]" />
            <h2 className="text-base font-semibold text-[#1E293B]">
              Section D: Coordinator Notes
            </h2>
          </div>

          <div>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#829B91]"
            />
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <Link href={`/teachers/${id}`}>
            <Button type="button" variant="outline" className="border-[#CBD5E1]">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#829B91] hover:bg-[#728B81] text-white px-6 shadow-sm"
          >
            {isSubmitting ? "Saving Updates..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
