"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  GraduationCap,
  School,
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  User,
  ShieldAlert,
  GitBranch,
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
import { InstitutionType, InstitutionStatus } from "@/types/institution";
import {
  createInstitutionAction,
  checkDuplicateInstitutionAction,
} from "@/lib/institutions/actions";

interface InitialBranchEntry {
  branch_name: string;
  city: string;
  district: string;
  contact_number: string;
  branch_head_name: string;
}

export default function AddInstitutionPage() {
  const router = useRouter();

  // Section A: Basic Info
  const [name, setName] = useState("");
  const [type, setType] = useState<InstitutionType>("SCHOOL");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Visakhapatnam");
  const [district, setDistrict] = useState("Visakhapatnam");
  const [state, setState] = useState("Andhra Pradesh");
  const [pincode, setPincode] = useState("");

  // Section B: Contact Info
  const [contactNumber, setContactNumber] = useState("");
  const [email, setEmail] = useState("");

  // Section C: Management Info
  const [principalName, setPrincipalName] = useState("");
  const [coordinatorName, setCoordinatorName] = useState("");
  const [coordinatorContact, setCoordinatorContact] = useState("");

  // Section D: Branch Info
  const [hasBranches, setHasBranches] = useState<"NO" | "YES">("NO");
  const [branches, setBranches] = useState<InitialBranchEntry[]>([]);

  // Form State
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // Duplicate Check on Name / Contact Blur
  const handleCheckDuplicates = async () => {
    if (!name.trim() || !contactNumber.trim()) return;
    try {
      const res = await checkDuplicateInstitutionAction(name, contactNumber, city);
      if (res.hasWarning && res.warning) {
        setDuplicateWarning(res.warning);
      } else {
        setDuplicateWarning(null);
      }
    } catch {
      // Ignore background warning errors
    }
  };

  const handleAddBranchRow = () => {
    setBranches((prev) => [
      ...prev,
      {
        branch_name: "",
        city: city || "Visakhapatnam",
        district: district || "Visakhapatnam",
        contact_number: "",
        branch_head_name: "",
      },
    ]);
  };

  const handleRemoveBranchRow = (index: number) => {
    setBranches((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleBranchChange = (
    index: number,
    field: keyof InitialBranchEntry,
    value: string
  ) => {
    setBranches((prev) => {
      const copy = [...prev];
      copy[index][field] = value;
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const res = await createInstitutionAction({
        institution_name: name,
        institution_type: type,
        address,
        city,
        district,
        state,
        pincode,
        contact_number: contactNumber,
        email,
        principal_name: principalName,
        teacher_coordinator_name: coordinatorName,
        teacher_coordinator_contact: coordinatorContact,
        has_multiple_branches: hasBranches === "YES",
        institution_status: "ACTIVE",
        initialBranches: hasBranches === "YES" ? branches : undefined,
      });

      if (!res.success || !res.institution) {
        setErrorMessage(res.error || "Failed to create institution.");
        setLoading(false);
      } else {
        // Redirect to new profile
        router.push(`/institutions/${res.institution.id}`);
      }
    } catch {
      setErrorMessage("An unexpected server error occurred. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Header */}
      <PageHeader
        title="Add New Institution"
        description="Register a participating school or college into the master institution directory."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Institutions", href: "/institutions" },
          { label: "Add Institution" },
        ]}
        actions={
          <Link href="/institutions">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Directory</span>
            </Button>
          </Link>
        }
      />

      {/* Error Alert */}
      {errorMessage && (
        <div className="rounded-xl bg-[#FDF3F2] border border-[#EAC4C1] p-4 text-xs text-[#9B2C2C] flex items-start gap-2.5 shadow-xs">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#C53030]" />
          <div>
            <span className="font-semibold block">Submission Error</span>
            <span>{errorMessage}</span>
          </div>
        </div>
      )}

      {/* Soft Duplicate Warning Notice */}
      {duplicateWarning && (
        <div className="rounded-xl bg-[#FEF8EC] border border-[#F6E0B5] p-4 text-xs text-[#8F5A0A] flex items-start justify-between gap-2.5 shadow-xs">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#D6A66C]" />
            <div>
              <span className="font-semibold block">Possible Duplicate Match Detected</span>
              <p className="mt-0.5 leading-relaxed">{duplicateWarning}</p>
              <p className="mt-1 text-[11px] text-[#A66D14]">
                If this is a legitimate independent institution or another branch, you may proceed with registration.
              </p>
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
        {/* SECTION A: BASIC INFORMATION */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section A: Basic Institution Information
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-ink-secondary">
              Core legal name, institution classification, and physical location details.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Institution Name */}
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary flex items-center gap-1">
                  <span>Institution Name</span>
                  <span className="text-error">*</span>
                </label>
                <Input
                  required
                  placeholder="e.g. Sri Chaitanya Techno School, Kendriya Vidyalaya..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={handleCheckDuplicates}
                  className="text-xs"
                />
              </div>

              {/* Institution Type */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary flex items-center gap-1">
                  <span>Institution Type</span>
                  <span className="text-error">*</span>
                </label>
                <Select
                  value={type}
                  onValueChange={(val) => setType(val as InstitutionType)}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SCHOOL">School (Primary / High)</SelectItem>
                    <SelectItem value="COLLEGE">College (Junior / Degree / Univ)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">
                Street Address / Campus Premises
              </label>
              <Input
                placeholder="e.g. Sector 4, MVP Colony, Near Double Road"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="text-xs"
              />
            </div>

            {/* Location Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary flex items-center gap-1">
                  <span>City / Town</span>
                  <span className="text-error">*</span>
                </label>
                <Input
                  required
                  placeholder="e.g. Visakhapatnam"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  onBlur={handleCheckDuplicates}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary flex items-center gap-1">
                  <span>District</span>
                  <span className="text-error">*</span>
                </label>
                <Input
                  required
                  placeholder="e.g. Visakhapatnam"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  State
                </label>
                <Input
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  PIN Code
                </label>
                <Input
                  placeholder="e.g. 530017"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="text-xs font-mono"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SECTION B: CONTACT INFORMATION */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section B: Official Contact Information
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-ink-secondary">
              Official institutional phone number and communication email address.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary flex items-center gap-1">
                  <span>Official Contact Number</span>
                  <span className="text-error">*</span>
                </label>
                <Input
                  required
                  placeholder="e.g. 0891-2784561 or 9848122334"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  onBlur={handleCheckDuplicates}
                  className="text-xs font-mono"
                />
                <span className="text-[11px] text-ink-muted">
                  Landline or mobile phone format stored as string.
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Official Email Address (Optional)
                </label>
                <Input
                  type="email"
                  placeholder="e.g. principal@institution.edu.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SECTION C: MANAGEMENT INFORMATION */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section C: Leadership & Teacher Coordinator
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-ink-secondary">
              Key institutional contacts for event coordination and verification.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Principal / Head of Institution
                </label>
                <Input
                  placeholder="e.g. Dr. K. Satyanarayana Sharma"
                  value={principalName}
                  onChange={(e) => setPrincipalName(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Teacher Coordinator Name
                </label>
                <Input
                  placeholder="e.g. P. V. Rama Rao"
                  value={coordinatorName}
                  onChange={(e) => setCoordinatorName(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Teacher Coordinator Contact
                </label>
                <Input
                  placeholder="e.g. 98481 22334"
                  value={coordinatorContact}
                  onChange={(e) => setCoordinatorContact(e.target.value)}
                  className="text-xs font-mono"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SECTION D: BRANCH INFORMATION */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section D: Branch Network Configuration
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-ink-secondary">
              Does this institution operate multiple campuses or branch locations?
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-[#FAFBF9]">
              <div>
                <span className="text-xs font-semibold text-ink-primary block">
                  Does this institution have multiple branches?
                </span>
                <span className="text-[11px] text-ink-muted block mt-0.5">
                  Select "Yes" if this institution has sub-campuses (e.g. Gajuwaka Branch, MVP Branch).
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHasBranches("NO")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    hasBranches === "NO"
                      ? "bg-primary text-white shadow-xs"
                      : "bg-white text-ink-secondary border border-border hover:bg-[#F0F2F0]"
                  }`}
                >
                  No (Standalone)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHasBranches("YES");
                    if (branches.length === 0) handleAddBranchRow();
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    hasBranches === "YES"
                      ? "bg-primary text-white shadow-xs"
                      : "bg-white text-ink-secondary border border-border hover:bg-[#F0F2F0]"
                  }`}
                >
                  Yes (Multi-Branch)
                </button>
              </div>
            </div>

            {hasBranches === "YES" && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-ink-primary block">
                      Initial Branch Entries
                    </span>
                    <span className="text-[11px] text-ink-muted">
                      You can add branches now, or save the institution first and add branches later.
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddBranchRow}
                    className="gap-1 text-xs h-7"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Another Branch</span>
                  </Button>
                </div>

                {branches.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-ink-muted">
                    No initial branches configured yet. Click "Add Another Branch" or save now and configure later.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {branches.map((brn, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl border border-border bg-[#FBFDFB] grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end"
                      >
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-[11px] font-medium text-ink-secondary">
                            Branch Name
                          </label>
                          <Input
                            placeholder="e.g. Gajuwaka Branch"
                            value={brn.branch_name}
                            onChange={(e) =>
                              handleBranchChange(idx, "branch_name", e.target.value)
                            }
                            className="text-xs h-8"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-ink-secondary">
                            Branch City
                          </label>
                          <Input
                            placeholder="City"
                            value={brn.city}
                            onChange={(e) =>
                              handleBranchChange(idx, "city", e.target.value)
                            }
                            className="text-xs h-8"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-ink-secondary">
                            Branch Contact
                          </label>
                          <Input
                            placeholder="Phone"
                            value={brn.contact_number}
                            onChange={(e) =>
                              handleBranchChange(idx, "contact_number", e.target.value)
                            }
                            className="text-xs h-8 font-mono"
                          />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <div className="flex-1 space-y-1">
                            <label className="text-[11px] font-medium text-ink-secondary">
                              Branch Head
                            </label>
                            <Input
                              placeholder="In-charge"
                              value={brn.branch_head_name}
                              onChange={(e) =>
                                handleBranchChange(idx, "branch_head_name", e.target.value)
                              }
                              className="text-xs h-8"
                            />
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveBranchRow(idx)}
                            className="h-8 w-8 p-0 text-error hover:bg-[#FDECEC] shrink-0"
                            title="Remove Branch"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Form Actions */}
        <div className="flex items-center justify-between pt-2">
          <Link href="/institutions">
            <Button type="button" variant="outline" size="sm" className="text-xs">
              Cancel
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <Button
              type="submit"
              size="sm"
              disabled={loading}
              className="gap-1.5 text-xs shadow-xs"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{loading ? "Creating Institution..." : "Save & Generate Institution ID"}</span>
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
