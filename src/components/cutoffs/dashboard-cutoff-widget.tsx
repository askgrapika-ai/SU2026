"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { RegistrationCutoff } from "@/types/cutoff";
import { getRegistrationCutoffsAction } from "@/lib/cutoffs/actions";
import { CountdownTimer } from "@/components/cutoffs/countdown-timer";
import { Clock, ArrowRight, MapPin, Calendar, CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react";

export function DashboardCutoffWidget() {
  const [cutoffs, setCutoffs] = useState<RegistrationCutoff[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getRegistrationCutoffsAction({ is_scheduled: true })
      .then((data) => {
        // Sort by start time / cutoff
        setCutoffs(data.slice(0, 4));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-2xl border border-border shadow-subtle text-center text-slate-400 text-xs">
        Loading live registration cutoffs...
      </div>
    );
  }

  if (cutoffs.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-[#E8EAE8] shadow-subtle p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#2D5A43] bg-[#E8F0EB] px-2 py-0.5 rounded">
              Phase 9 Live Automation
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-slate-700">T-10m Automatic Cutoff</span>
          </div>
          <h2 className="text-lg font-bold text-[#292D32] mt-0.5">
            Active Registration Cutdowns & Statuses
          </h2>
        </div>

        <Link
          href="/registrations/control"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#829B91] hover:text-[#71877e] transition"
        >
          <span>Open Full Cutoff Console</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cutoffs.map((item) => (
          <div
            key={item.id}
            className="p-4 rounded-xl border border-slate-200 bg-[#F8F9F8] flex flex-col justify-between space-y-3"
          >
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                <span className="font-mono font-bold text-slate-700">{item.competition_code}</span>
                <span>Day {item.event_day} (17 Dec)</span>
              </div>
              <h3 className="font-bold text-sm text-slate-900 leading-tight">
                {item.competition_name_english.toUpperCase()}
              </h3>
              <p className="text-[11px] text-slate-500 font-telugu mt-0.5">
                {item.competition_name_telugu}
              </p>
            </div>

            <div className="space-y-1 text-xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200/80">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 text-[11px]">Starts:</span>
                <span className="font-mono font-semibold text-slate-800">
                  {item.scheduled_start_time} IST
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 text-[11px]">Closes:</span>
                <span className="font-mono font-bold text-slate-900">
                  {item.effective_cutoff_time} IST
                </span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-slate-100 text-[11px]">
                <span className="text-slate-400 truncate max-w-[100px]">{item.venue_name}</span>
                <span className="text-slate-500 uppercase">{item.participation_format}</span>
              </div>
            </div>

            <div className="pt-1">
              <CountdownTimer
                effectiveCutoffAt={item.effective_cutoff_at ?? null}
                scheduledStartTime={item.scheduled_start_time ?? null}
                initialStatus={item.status}
                overrideType={item.override_type}
                isAcceptingRegistrations={item.is_accepting_registrations}
                allowUnscheduled={item.allow_unscheduled_registration}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
