"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Download, AlertTriangle, CheckCircle2, Lock, RefreshCw } from "lucide-react";
import { clearFestivalDataAction, exportFestivalBackupAction } from "@/lib/persistence/actions";

export function DatabaseResetPanel({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [scope, setScope] = useState<"ALL_PARTICIPANT_DATA" | "REGISTRATIONS_AND_WINNERS_ONLY">(
    "ALL_PARTICIPANT_DATA"
  );
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const handleConfirmClear = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      const res = await clearFestivalDataAction({ password, scope });
      if (res.success) {
        setFeedback({ type: "success", message: res.message });
        setPassword("");
        setModalOpen(false);
        router.refresh();
      } else {
        setFeedback({ type: "error", message: res.message });
      }
    } catch {
      setFeedback({ type: "error", message: "Unexpected error while clearing data." });
    } finally {
      setLoading(false);
    }
  };

  const handleExportBackup = async () => {
    setExporting(true);
    try {
      const res = await exportFestivalBackupAction();
      if (res.success && res.backup) {
        const blob = new Blob([JSON.stringify(res.backup, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `SU2026_Backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setPassword("");
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 shadow-2xs transition-all"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear / Reset All Data
        </button>
      ) : (
        <div className="bg-white border-2 border-rose-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-rose-800 font-bold text-base">
                <AlertTriangle className="h-5 w-5 text-rose-600" />
                <span>Reset &amp; Clear Uploaded Festival Data</span>
              </div>
              <p className="text-xs text-slate-600 max-w-xl">
                Uploaded the wrong Excel spreadsheet or want a completely fresh start? Download a
                backup if needed, then clear all registrations, students, schools, and winners back
                to <strong>0</strong> (token counters reset to <code>01</code>).
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={handleExportBackup}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                {exporting ? "Exporting..." : "Download JSON Backup"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setPassword("");
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Whole Data
              </button>
            </div>
          </div>

          {feedback && !modalOpen && (
            <div
              className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                feedback.type === "success"
                  ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border border-rose-200 text-rose-800"
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{feedback.message}</span>
            </div>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Clear Uploaded Festival Data</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  This removes data from both the live screens and your Supabase database. Master 14
                  competitions, schedules, and login accounts are always preserved.
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmClear} className="space-y-4">
              <div className="space-y-2 text-xs">
                <label className="font-bold text-slate-700 block">Choose what to clear:</label>
                <label className="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer hover:bg-slate-50">
                  <input
                    type="radio"
                    name="scope"
                    checked={scope === "ALL_PARTICIPANT_DATA"}
                    onChange={() => setScope("ALL_PARTICIPANT_DATA")}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="font-bold text-slate-900">
                      Clear Whole Data (Recommended for Fresh Excel Re-upload)
                    </div>
                    <div className="text-slate-500">
                      Deletes all Registrations, Students, Schools/Colleges, Attendance &amp;
                      Winners. Resets all tokens to <code>BG-01</code>, <code>REG-2026-00001</code>.
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer hover:bg-slate-50">
                  <input
                    type="radio"
                    name="scope"
                    checked={scope === "REGISTRATIONS_AND_WINNERS_ONLY"}
                    onChange={() => setScope("REGISTRATIONS_AND_WINNERS_ONLY")}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="font-bold text-slate-900">
                      Clear Registrations &amp; Winners Only
                    </div>
                    <div className="text-slate-500">
                      Keeps your master list of Schools and Students, deletes event entries and
                      winners.
                    </div>
                  </div>
                </label>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5" />
                  Enter Authorization Password (SU2026):
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter SU2026"
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                  autoFocus
                  required
                />
              </div>

              {feedback && (
                <div
                  className={`p-2.5 rounded-lg text-xs font-medium ${
                    feedback.type === "error"
                      ? "bg-rose-50 text-rose-800 border border-rose-200"
                      : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  }`}
                >
                  {feedback.message}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border hover:bg-slate-50 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !password}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Clearing...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-3.5 w-3.5" />
                      Confirm &amp; Clear Data
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
