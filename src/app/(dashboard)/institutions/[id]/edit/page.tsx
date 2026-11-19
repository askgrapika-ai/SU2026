"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  GraduationCap,
  School,
  ArrowLeft,
  Save,
  AlertTriangle,
  Lock,
  Phone,
  Mail,
  MapPin,
  User,
  ShieldCheck,
  Calendar,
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
import { InstitutionType, InstitutionWithBranches } from "@/types/institution";
import {
  getInstitutionByIdAction,
  updateInstitutionAction,
} from "@/lib/institutions/actions";

export default function EditInstitutionPage() {
  const params = useParams();
  const router = useRouter();
  const idOrCode = params.id as string;

  const [institution, setInstitution] = useState<InstitutionWithBranches | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState("");
  const [type, setType] = useState<InstitutionType>("SCHOOL");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [email, setEmail] = useState("");
  const [principalName, setPrincipalName] = useState("");
  const [coordinatorName, setCoordinatorName] = useState("");
  const [coordinatorContact, setCoordinatorContact] = useState("");

  useEffect(() => {
    async function fetchRecord() {
      setLoading(true);
      try {
        const res = await getInstitutionByIdAction(idOrCode);
        if (res.success && res.institution) {
          const inst = res.institution;
          setInstitution(inst);
          setName(inst.institution_name);
          setType(inst.institution_type);
          setAddress(inst.address || "");
          setCity(inst.city);
          setDistrict(inst.district);
          setState(inst.state);
          setPincode(inst.pincode || "");
          setContactNumber(inst.contact_number);
          setEmail(inst.email || "");
          setPrincipalName(inst.principal_name || "");
          setCoordinatorName(inst.teacher_coordinator_name || "");
          setCoordinatorContact(inst.teacher_coordinator_contact || "");
        } else {
          setError(res.error || "Institution record not found.");
        }
      } catch {
        setError("Error loading institution data.");
      } finally {
        setLoading(false);
      }
    }
    fetchRecord();
  }, [idOrCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!institution) return;
    setSaving(true);
    setError(null);

    try {
      const res = await updateInstitutionAction(institution.id, {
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
      });

      if (res.success) {
        router.push(`/institutions/${institution.id}`);
      } else {
        setError(res.error || "Failed to update institution.");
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
        <LoadingState label="Loading institution details for editing..." />
      </div>
    );
  }

  if (error || !institution) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto py-12">
        <EmptyState
          icon={Building2}
          title="Cannot Edit Record"
          description={error || "Institution record could not be loaded."}
          actionLabel="Back to Institutions Directory"
          actionHref="/institutions"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <PageHeader
        title={`Edit: ${institution.institution_name}`}
        description={`Modify information for ${institution.institution_code}. Institution code is immutable.`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Institutions", href: "/institutions" },
          { label: institution.institution_name, href: `/institutions/${institution.id}` },
          { label: "Edit" },
        ]}
        actions={
          <Link href={`/institutions/${institution.id}`}>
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
              Immutable Identifier: {institution.institution_code}
            </span>
            <span className="text-[11px] text-ink-muted">
              Institution ID and registration timestamp ({new Date(institution.created_at).toLocaleDateString()}) are permanently preserved by database integrity rules.
            </span>
          </div>
        </div>
        <Badge variant="outline" className="font-mono text-xs border-border bg-white text-primary">
          {institution.institution_code}
        </Badge>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION A: BASIC INFORMATION */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section A: Institution Details
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary flex items-center gap-1">
                  <span>Institution Name</span>
                  <span className="text-error">*</span>
                </label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="text-xs"
                />
              </div>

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
                    <SelectItem value="SCHOOL">School</SelectItem>
                    <SelectItem value="COLLEGE">College</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">
                Street Address / Premises
              </label>
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary">City *</label>
                <Input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary">District *</label>
                <Input
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">State</label>
                <Input
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">PIN Code</label>
                <Input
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
                Section B: Official Contact
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-primary">
                  Official Contact Number *
                </label>
                <Input
                  required
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  className="text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Official Email Address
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

        {/* SECTION C: MANAGEMENT INFORMATION */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-ink-primary">
                Section C: Leadership Contacts
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Principal / Head of Institution
                </label>
                <Input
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
                  value={coordinatorContact}
                  onChange={(e) => setCoordinatorContact(e.target.value)}
                  className="text-xs font-mono"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit Actions */}
        <div className="flex items-center justify-between pt-2">
          <Link href={`/institutions/${institution.id}`}>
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
            <span>{saving ? "Saving Changes..." : "Commit Profile Changes"}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
