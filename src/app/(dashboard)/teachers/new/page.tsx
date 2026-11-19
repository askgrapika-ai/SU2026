"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  GraduationCap,
  ArrowLeft,
  Building2,
  Phone,
  Mail,
  FileText,
  User,
  CheckCircle2,
  AlertCircle,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { INITIAL_INSTITUTIONS, INITIAL_BRANCHES } from "@/lib/institutions/store";
import { createTeacherAction } from "@/lib/teachers/actions";

export default function AddTeacherPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form State
  // Section A: Basic Info
  const [teacherName, setTeacherName] = useState("");
  const [designation, setDesignation] = useState("");
  const [department, setDepartment] = useState("");

  // Section B: Institution Info
  const [selectedType, setSelectedType] = useState<"ALL" | "SCHOOL" | "COLLEGE">("ALL");
  const [selectedInstitutionId, setSelectedInstitutionId] = useState("");
  const [selectedBranchId, setSelectedBranchId] = useState("");

  // Section C: Contact Info
  const [contactNumber, setContactNumber] = useState("");
  const [alternateContactNumber, setAlternateContactNumber] = useState("");
  const [email, setEmail] = useState("");

  // Section D: Additional Info
  const [notes, setNotes] = useState("");

  // Filter institutions by type
  const filteredInstitutions = INITIAL_INSTITUTIONS.filter((inst) => {
    if (selectedType === "ALL") return true;
    return inst.institution_type === selectedType;
  });

  // Filter branches belonging to the selected institution
  const availableBranches = INITIAL_BRANCHES.filter(
    (b) => b.institution_id === selectedInstitutionId
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validation
    if (!teacherName.trim()) {
      setErrorMessage("Teacher Name is required.");
      return;
    }
    if (!designation.trim()) {
      setErrorMessage("Designation is required (e.g., Sanskrit Teacher, Cultural Coordinator).");
      return;
    }
    if (!selectedInstitutionId) {
      setErrorMessage("Please select an associated institution.");
      return;
    }
    if (!contactNumber.trim()) {
      setErrorMessage("Primary Contact Number is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createTeacherAction({
        teacher_name: teacherName.trim(),
        designation: designation.trim(),
        department: department.trim() || null,
        institution_id: selectedInstitutionId,
        branch_id: selectedBranchId || null,
        contact_number: contactNumber.trim(),
        alternate_contact_number: alternateContactNumber.trim() || null,
        email: email.trim() || null,
        notes: notes.trim() || null,
      });

      if (res.success && res.teacher) {
        router.push(`/teachers/${res.teacher.id}`);
      } else {
        setErrorMessage(res.error || "Failed to create teacher profile.");
        setIsSubmitting(false);
      }
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-3">
          <Link href="/teachers">
            <Button variant="ghost" size="sm" className="h-9 w-9 p-0 text-[#64748B]">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#829B91]">
                Phase 6 • Faculty Master
              </span>
              <Badge variant="outline" className="border-[#829B91] text-[#829B91] bg-[#829B91]/10 text-[11px] font-mono">
                Atomic ID Sequence
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1E293B] flex items-center gap-2">
              <GraduationCap className="h-6 w-6 text-[#829B91]" />
              Add Teacher Profile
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
          <div className="flex items-center gap-2 pb-2 border-b border-[#F1F5F9]">
            <User className="h-5 w-5 text-[#829B91]" />
            <h2 className="text-base font-semibold text-[#1E293B]">
              Section A: Basic Information
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Teacher Full Name <span className="text-rose-500">*</span>
              </label>
              <Input
                placeholder="e.g. Dr. K. S. Rao, Smt. Radha Kumari"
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
                placeholder="e.g. Senior Sanskrit Teacher, Cultural In-charge"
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
                placeholder="e.g. Department of Telugu Literature, Fine Arts, High School Academics"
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

          <div className="space-y-4">
            {/* Institution Type Filter */}
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                1. Filter by Institution Type
              </label>
              <div className="flex gap-2">
                {[
                  { key: "ALL", label: "All Types" },
                  { key: "SCHOOL", label: "Schools Only" },
                  { key: "COLLEGE", label: "Colleges Only" },
                ].map((type) => (
                  <button
                    key={type.key}
                    type="button"
                    onClick={() => {
                      setSelectedType(type.key as any);
                      setSelectedInstitutionId("");
                      setSelectedBranchId("");
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      selectedType === type.key
                        ? "bg-[#829B91] text-white border-[#829B91]"
                        : "bg-[#F8FAFC] text-[#64748B] border-[#E2E8F0] hover:bg-[#F1F5F9]"
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Institution Select */}
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                2. Select Institution <span className="text-rose-500">*</span>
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
                <option value="">-- Choose participating school or college --</option>
                {filteredInstitutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.institution_code} • {inst.institution_name} ({inst.institution_type})
                  </option>
                ))}
              </select>
            </div>

            {/* Branch Select */}
            {selectedInstitutionId && (
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  3. Select Branch (Optional)
                </label>
                {availableBranches.length > 0 ? (
                  <select
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#829B91]"
                  >
                    <option value="">-- Main Campus / Institution-Wide --</option>
                    {availableBranches.map((br) => (
                      <option key={br.id} value={br.id}>
                        {br.branch_code} • {br.branch_name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] text-xs text-[#64748B]">
                    This institution has no sub-branches registered. Teacher will be affiliated with the main institution master.
                  </div>
                )}
              </div>
            )}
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
                placeholder="10-digit mobile number"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                required
                className="bg-[#F8FAFC] font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Alternate Phone Number (Optional)
              </label>
              <Input
                placeholder="Secondary phone / WhatsApp"
                value={alternateContactNumber}
                onChange={(e) => setAlternateContactNumber(e.target.value)}
                className="bg-[#F8FAFC] font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Email Address (Optional)
              </label>
              <Input
                type="email"
                placeholder="faculty@institution.edu.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-[#F8FAFC] text-sm"
              />
            </div>
          </div>
        </div>

        {/* SECTION D: ADDITIONAL INFORMATION */}
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#F1F5F9]">
            <FileText className="h-5 w-5 text-[#829B91]" />
            <h2 className="text-base font-semibold text-[#1E293B]">
              Section D: Coordinator Notes & Special Instructions
            </h2>
          </div>

          <div>
            <textarea
              rows={3}
              placeholder="Add any specific responsibilities, festival event preferences, or advisory notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-sm text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#829B91]"
            />
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <Link href="/teachers">
            <Button type="button" variant="outline" className="border-[#CBD5E1]">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#829B91] hover:bg-[#728B81] text-white px-6 shadow-sm"
          >
            {isSubmitting ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Generating Teacher ID & Saving...
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Save className="h-4 w-4" />
                Register Teacher Profile
              </div>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
