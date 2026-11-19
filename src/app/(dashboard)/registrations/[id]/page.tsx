import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ClipboardList,
  CheckCircle2,
  XCircle,
  Calendar,
  Building2,
  User,
  Users,
  Printer,
  ArrowLeft,
  Trophy,
  Clock,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { getRegistrationByIdAction } from "@/lib/registrations/actions";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function RegistrationDetailsPage({ params }: PageProps) {
  const { id } = await params;
  const res = await getRegistrationByIdAction(id);

  if (!res.success || !res.registration) {
    notFound();
  }

  const reg = res.registration;
  const isTeam = reg.participation_type === "GROUP";

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/registrations"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Registrations
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {}}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Entry Slip
          </button>
        </div>
      </div>

      {/* Main Header Dossier Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-2xl bg-[#829B91]/15 text-[#829B91] flex items-center justify-center font-bold shrink-0">
              {isTeam ? <Users className="h-7 w-7" /> : <ClipboardList className="h-7 w-7" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xl font-black text-slate-900">
                  {reg.registration_code}
                </span>
                {reg.registration_status === "CONFIRMED" ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirmed Entry
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                    <XCircle className="h-3.5 w-3.5" />
                    Cancelled Registration
                  </span>
                )}
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    reg.registration_type === "SPOT_REGISTRATION"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-teal-100 text-teal-800"
                  }`}
                >
                  {reg.registration_type === "SPOT_REGISTRATION" ? "Spot Registration" : "Pre-Registration"}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                  {reg.participation_type}
                </span>
              </div>
              <h1 className="text-xl font-bold text-slate-800 mt-1">
                {isTeam && reg.team ? reg.team.team_name : reg.students[0]?.student_name}
              </h1>
              <p className="text-xs text-slate-500">
                Registered on {new Date(reg.registered_at).toLocaleString("en-IN", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                by {reg.registered_by_name || "Authorized Desk"}
              </p>
            </div>
          </div>
        </div>

        {/* Cancellation Notice if Cancelled */}
        {reg.registration_status === "CANCELLED" && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-1 text-xs text-rose-900">
            <div className="flex items-center gap-2 font-bold text-rose-800">
              <AlertTriangle className="h-4 w-4" />
              Registration Cancelled
            </div>
            <p>
              <strong>Reason:</strong> {reg.cancellation_reason || "Not specified"}
            </p>
            <p className="text-rose-700">
              Cancelled on{" "}
              {reg.cancelled_at
                ? new Date(reg.cancelled_at).toLocaleString()
                : "Record date"}{" "}
              by {reg.cancelled_by_name || "Admin"}.
            </p>
          </div>
        )}

        {/* SECTION A: COMPETITION DETAILS */}
        <div className="pt-2 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Trophy className="h-4 w-4 text-[#829B91]" />
            Section A: Competition & Event Day Information
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs">
            <div>
              <span className="text-slate-400 block font-medium">Competition Code:</span>
              <strong className="text-slate-900 font-mono text-sm">{reg.competition_code}</strong>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">English Name:</span>
              <strong className="text-slate-900 text-sm">{reg.competition_name_english}</strong>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Telugu Name:</span>
              <strong className="text-slate-900 text-sm">{reg.competition_name_telugu}</strong>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Event Day & Schedule:</span>
              <strong className="text-slate-900 text-sm">
                Day {reg.event_day} ({reg.event_day === 1 ? "17 Dec" : reg.event_day === 2 ? "18 Dec" : "19 Dec 2026"})
              </strong>
            </div>
          </div>
        </div>

        {/* SECTION B: INSTITUTION DETAILS */}
        <div className="pt-2 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Building2 className="h-4 w-4 text-[#829B91]" />
            Section B: Representing Institution
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs">
            <div>
              <span className="text-slate-400 block font-medium">Institution Name:</span>
              <strong className="text-slate-900 text-sm">{reg.institution_name}</strong>
              <span className="text-slate-400 font-mono block mt-0.5">{reg.institution_code}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Campus Branch:</span>
              <span className="text-slate-800 text-sm font-semibold">
                {reg.branch_name || "Main Central Campus"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Age Category:</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-[#829B91]/15 text-[#829B91]">
                {reg.category_name}
              </span>
            </div>
          </div>
        </div>

        {/* SECTION C: PARTICIPANT(S) ROSTER */}
        <div className="pt-2 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <User className="h-4 w-4 text-[#829B91]" />
              Section C: Enrolled Participant(s)
            </div>
            {isTeam && reg.team && (
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                Team Code: {reg.team.team_code} ({reg.team.member_count} Members)
              </span>
            )}
          </div>

          {/* Roster Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600 uppercase border-b">
                <tr>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Student Name</th>
                  <th className="py-2.5 px-3">Permanent Student ID</th>
                  <th className="py-2.5 px-3">Class</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Parent Phone</th>
                  <th className="py-2.5 px-3 text-right">Master Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reg.students.map((st) => (
                  <tr key={st.student_id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                          st.participation_role === "TEAM_LEADER"
                            ? "bg-amber-100 text-amber-800 border border-amber-300"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {st.participation_role === "TEAM_LEADER" ? "Team Leader" : "Participant"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{st.student_name}</td>
                    <td className="py-2.5 px-3 font-mono text-xs font-bold text-[#829B91]">
                      {st.student_code}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{st.class_name}</td>
                    <td className="py-2.5 px-3 text-slate-600">{st.category_name}</td>
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-600">{st.parent_phone}</td>
                    <td className="py-2.5 px-3 text-right">
                      <Link
                        href={`/students/${st.student_id}`}
                        className="text-xs font-bold text-[#829B91] hover:underline"
                      >
                        View Profile →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION D: AUDIT & LIFECYCLE HISTORY */}
        <div className="pt-2 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Clock className="h-4 w-4 text-[#829B91]" />
            Section D: Administrative Audit History
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-600 space-y-1.5 font-mono">
            <div>• Registration Created: {new Date(reg.registered_at).toISOString()}</div>
            <div>• Authorizing User: {reg.registered_by_name || "Trust Desk Officer"} ({reg.registered_by || "usr-admin"})</div>
            <div>• Last Modified: {new Date(reg.updated_at).toISOString()}</div>
            <div>• Database Primary Key: {reg.id}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
