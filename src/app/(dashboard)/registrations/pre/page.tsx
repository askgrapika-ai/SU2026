"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { RegistrationDirectory } from "@/components/registrations/registration-directory";
import { PreRegistrationVerificationConsole } from "@/components/registrations/pre-registration-verification-console";
import {
  User,
  Users,
  Upload,
  RefreshCw,
  Calendar,
  UserCheck,
  ClipboardList,
  Sparkles,
} from "lucide-react";

export default function PreRegistrationsPage() {
  const [viewMode, setViewMode] = useState<"VERIFICATION" | "DIRECTORY">("VERIFICATION");

  return (
    <div className="space-y-6">
      {/* Advance Pre-Registration Banner */}
      <div className="bg-linear-to-r from-[#426C5B]/15 via-teal-50 to-white p-5 rounded-2xl border border-[#426C5B]/25 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#426C5B] text-white mb-2">
            <UserCheck className="h-3.5 w-3.5" />
            Pre-Registration Arrival Desk & Verification
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Pre-Registration Verification & Attendance Desk
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl mt-0.5">
            Cross-check pre-registered participants arriving on-ground. Mark individual contestants <strong>Present</strong>, verify entire school batches with teachers, and print finalized judge calling sheets.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <Link
            href="/registrations/individual"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg bg-[#426C5B] hover:bg-[#345749] text-white shadow-xs transition-all"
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

      {/* TOP LEVEL VIEW TOGGLE (VERIFICATION CONSOLE VS MASTER DIRECTORY) */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2 print:hidden">
        <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setViewMode("VERIFICATION")}
            className={`px-4 py-2 text-sm font-bold rounded-lg transition-all flex items-center gap-2 ${
              viewMode === "VERIFICATION"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <UserCheck className="h-4 w-4 text-[#426C5B]" />
            <span>Attendance & Desk Verification Console</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("DIRECTORY")}
            className={`px-4 py-2 text-sm font-bold rounded-lg transition-all flex items-center gap-2 ${
              viewMode === "DIRECTORY"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ClipboardList className="h-4 w-4 text-slate-500" />
            <span>Master Registration Records</span>
          </button>
        </div>
      </div>

      {/* VIEW CONTENT */}
      {viewMode === "VERIFICATION" ? (
        <PreRegistrationVerificationConsole />
      ) : (
        <Suspense
          fallback={
            <div className="p-12 text-center text-slate-400">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-[#426C5B]" />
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
      )}
    </div>
  );
}
