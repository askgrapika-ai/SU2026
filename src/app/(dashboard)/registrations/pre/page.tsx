import React, { Suspense } from "react";
import Link from "next/link";
import { RegistrationDirectory } from "@/components/registrations/registration-directory";
import { User, Users, Upload, RefreshCw, Calendar, Sparkles } from "lucide-react";

export default function PreRegistrationsPage() {
  return (
    <div className="space-y-6">
      {/* Advance Pre-Registration Banner */}
      <div className="bg-linear-to-r from-[#829B91]/15 via-teal-50 to-white p-5 rounded-2xl border border-[#829B91]/25 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#829B91] text-white mb-2">
            <Calendar className="h-3.5 w-3.5" />
            Advance Window Active
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Pre-Registration Portal (Prior to 17 Dec 2026)
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl mt-0.5">
            Participating schools and colleges enroll student representatives and cultural squads in advance.
            All master profiles link cleanly without duplicate records.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/registrations/individual"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg bg-[#829B91] hover:bg-[#6e847b] text-white shadow-xs transition-all"
          >
            <User className="h-4 w-4" />
            + Single Student
          </Link>
          <Link
            href="/registrations/group"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-xs transition-all"
          >
            <Users className="h-4 w-4" />
            + Team Squad
          </Link>
          <Link
            href="/registrations/import"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white shadow-xs transition-all"
          >
            <Upload className="h-4 w-4" />
            Bulk Import
          </Link>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="p-12 text-center text-slate-400">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-[#829B91]" />
            Loading pre-registrations...
          </div>
        }
      >
        <RegistrationDirectory
          initialType="PRE_REGISTRATION"
          pageTitle="Pre-Registrations Directory"
          pageSubtitle="All registrations submitted in advance by participating schools and junior/degree colleges."
        />
      </Suspense>
    </div>
  );
}
