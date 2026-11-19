"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  GraduationCap,
  ArrowLeft,
  MapPin,
  ShieldCheck,
  Calendar,
  Clock,
  Info,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getTeacherByIdAction } from "@/lib/teachers/actions";
import { Teacher, TeacherVenueAssignment } from "@/types/teacher";

export default function TeacherVenueAssignmentPreparationPage() {
  const params = useParams();
  const id = params?.id as string;
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [venueAssignments, setVenueAssignments] = useState<TeacherVenueAssignment[]>([]);

  useEffect(() => {
    async function load() {
      const res = await getTeacherByIdAction(id);
      if (res.success && "teacher" in res && res.teacher) {
        setTeacher(res.teacher);
        setVenueAssignments(res.venueAssignments || []);
      }
    }
    if (id) load();
  }, [id]);

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Top Header */}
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
                Phase 6 • Architecture Preparation
              </span>
              <Badge variant="outline" className="border-[#829B91] text-[#829B91] bg-[#829B91]/10 text-[11px] font-mono">
                {teacher?.teacher_code}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1E293B] flex items-center gap-2">
              <MapPin className="h-6 w-6 text-[#829B91]" />
              Venue Assignment Preparation
            </h1>
          </div>
        </div>
      </div>

      {/* Teacher Summary Strip */}
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <span className="text-[#94A3B8] block">Faculty Coordinator:</span>
          <span className="text-sm font-semibold text-[#1E293B]">{teacher?.teacher_name}</span>{" "}
          <span className="text-[#64748B]">({teacher?.designation})</span>
        </div>
        <div>
          <span className="text-[#94A3B8] block">Institution:</span>
          <span className="font-medium text-[#334155]">{teacher?.institution_name}</span>
        </div>
        <div>
          <span className="text-[#94A3B8] block">Assigned Venues:</span>
          <span className="font-mono text-sm font-bold text-[#829B91]">
            {venueAssignments.length} Prepared
          </span>
        </div>
      </div>

      {/* Informational Architecture Card */}
      <div className="bg-white p-6 rounded-xl border border-[#E2E8F0] shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 pb-2 border-b border-[#F1F5F9]">
          <Info className="h-5 w-5 text-[#829B91]" />
          <h2 className="text-base font-semibold text-[#1E293B]">
            Phase 8 Venue Assignment Architectural Design
          </h2>
        </div>

        <p className="text-sm text-[#475569] leading-relaxed">
          The database relationship <code className="font-mono text-[#829B91] bg-[#F1F5F9] px-1.5 py-0.5 rounded">teacher_venue_assignments</code> has been established with full schema integrity. In strict adherence to development boundaries:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] text-xs space-y-1">
            <span className="font-semibold text-[#1E293B] block">1. Foreign Key Ready</span>
            <p className="text-[#64748B]">
              Prepared to link directly to <code className="font-mono text-[#829B91]">venues(id)</code> when the venues master table is finalized in Phase 8.
            </p>
          </div>
          <div className="p-3.5 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] text-xs space-y-1">
            <span className="font-semibold text-[#1E293B] block">2. Strict Isolation</span>
            <p className="text-[#64748B]">
              No fake venue master records or phantom rooms are invented prior to the formal Phase 8 rollout.
            </p>
          </div>
          <div className="p-3.5 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] text-xs space-y-1">
            <span className="font-semibold text-[#1E293B] block">3. Multi-Venue Roles</span>
            <p className="text-[#64748B]">
              Supports Venue In-Charge, Stage Manager, and Discipline Coordinator assignments across festival event days.
            </p>
          </div>
        </div>
      </div>

      {/* Prepared Assignments Dossier */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className="p-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1E293B] flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#829B91]" />
            Prepared Venue Duty Records ({venueAssignments.length})
          </h2>
          <Badge variant="outline" className="border-emerald-300 text-emerald-800 text-xs">
            Schema Active
          </Badge>
        </div>

        <div className="p-4 space-y-3">
          {venueAssignments.length === 0 ? (
            <p className="text-xs text-[#94A3B8] italic text-center py-6">
              No venue allocations currently drafted for this teacher profile. Full venue scheduling will be enabled upon Phase 8 deployment.
            </p>
          ) : (
            venueAssignments.map((va) => (
              <div
                key={va.id}
                className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-[#1E293B] text-sm">{va.venue_name}</div>
                  <div className="text-[#64748B] mt-0.5">
                    Assigned Duty: <span className="font-mono text-[#829B91] font-semibold">{va.assignment_type.replace(/_/g, " ")}</span>
                  </div>
                  {va.notes && (
                    <div className="text-[11px] text-[#94A3B8] italic mt-1">{va.notes}</div>
                  )}
                </div>
                <Badge variant="secondary" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200">
                  {va.status}
                </Badge>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
