import React from "react";
import { Database, CheckCircle2, AlertTriangle, Server } from "lucide-react";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";
import { getPersistenceStatus } from "@/lib/persistence/cloud-store";
import { getRegistrationStats } from "@/lib/registrations/store";
import { getWinnerStats } from "@/lib/winners/store";
import { DatabaseResetPanel } from "@/components/settings/database-reset-panel";

export const dynamic = "force-dynamic";

export default async function DatabaseBackupSettingsPage() {
  await ensureAppStateHydrated();
  const status = getPersistenceStatus();
  const regStats = getRegistrationStats();
  const winStats = getWinnerStats();

  const sqlSnippet = `CREATE TABLE IF NOT EXISTS public.bsu_app_state (
  state_key TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.bsu_app_state ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow full access for BSU2026 app" ON public.bsu_app_state;
CREATE POLICY "Allow full access for BSU2026 app"
  ON public.bsu_app_state FOR ALL USING (true) WITH CHECK (true);`;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3 border-b pb-4">
        <div className="h-10 w-10 rounded-xl bg-soft-green text-[#426C5B] flex items-center justify-center">
          <Database className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Cloud Database &amp; Persistence Status</h1>
          <p className="text-sm text-slate-500">
            Vercel serverless persistence health, Supabase setup guide, and live record counts.
          </p>
        </div>
      </div>

      {/* Live Status Banner */}
      <div
        className={`rounded-2xl border p-5 flex items-start gap-3 ${
          status.mode === "SUPABASE_CLOUD"
            ? "bg-emerald-50 border-emerald-300 text-emerald-950"
            : status.mode === "LOCAL_DISK"
            ? "bg-sky-50 border-sky-200 text-sky-950"
            : "bg-amber-50 border-amber-300 text-amber-950"
        }`}
      >
        {status.mode === "SUPABASE_CLOUD" ? (
          <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="h-6 w-6 text-amber-600 shrink-0 mt-0.5" />
        )}
        <div className="space-y-1 text-sm">
          <div className="font-bold text-base">
            Active Storage Mode:{" "}
            {status.mode === "SUPABASE_CLOUD"
              ? "Supabase Cloud Postgres (Production Ready)"
              : status.mode === "LOCAL_DISK"
              ? "Local Disk JSON (.bsu-local-state.json)"
              : "Ephemeral Serverless Memory (Action Required for Live Persistence)"}
          </div>
          <p className="text-xs opacity-90">
            {status.mode === "SUPABASE_CLOUD"
              ? `Synced with ${status.supabaseUrl} (table: ${status.tableName}). Last synced: ${
                  status.lastSavedAt || status.lastHydratedAt || "Ready"
                }.`
              : "For permanent multi-device sync on Vercel, connect a free Supabase project using the 2-minute setup steps below."}
          </p>
          {status.lastError && (
            <p className="text-xs font-mono bg-rose-100 text-rose-800 px-2 py-1 rounded mt-1">
              Last Sync Notice: {status.lastError}
            </p>
          )}
        </div>
      </div>

      {/* Live Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border rounded-xl p-4">
          <div className="text-xs text-slate-500">Total Registrations</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{regStats.totalRegistrations}</div>
        </div>
        <div className="bg-white border rounded-xl p-4">
          <div className="text-xs text-slate-500">Pre-Registrations</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{regStats.preRegistrations}</div>
        </div>
        <div className="bg-white border rounded-xl p-4">
          <div className="text-xs text-slate-500">Spot Entries</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{regStats.spotRegistrations}</div>
        </div>
        <div className="bg-white border rounded-xl p-4">
          <div className="text-xs text-slate-500">Declared Winners</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{winStats.totalWinners}</div>
        </div>
      </div>

      {/* Danger Zone / Clear & Backup Data */}
      <DatabaseResetPanel />

      {/* 3-Step Supabase Setup Guide for Vercel */}
      <div className="bg-white border rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          <Server className="h-4 w-4 text-[#426C5B]" />
          <span>2-Minute Vercel + Supabase Persistence Setup</span>
        </div>
        <ol className="list-decimal list-inside space-y-2 text-xs text-slate-700">
          <li>Create a free project at <strong>supabase.com</strong>.</li>
          <li>Open <strong>SQL Editor</strong> in Supabase and run this SQL once:</li>
        </ol>
        <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs overflow-x-auto font-mono">
          {sqlSnippet}
        </pre>
        <ol start={3} className="list-decimal list-inside space-y-2 text-xs text-slate-700">
          <li>
            In <strong>Vercel Project Settings → Environment Variables</strong>, add:
            <ul className="list-disc list-inside ml-5 mt-1 font-mono text-[11px] space-y-1 text-slate-600">
              <li>NEXT_PUBLIC_SUPABASE_URL = your Supabase Project URL</li>
              <li>NEXT_PUBLIC_SUPABASE_ANON_KEY = your Supabase anon public key</li>
              <li>NEXT_PUBLIC_APP_TIMEZONE = Asia/Kolkata</li>
            </ul>
          </li>
          <li>Redeploy once in Vercel. All Excel imports, desk check-ins, and winners will save permanently.</li>
        </ol>
      </div>
    </div>
  );
}
