"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Users,
  Building2,
  Trophy,
  ArrowRight,
  RefreshCw,
  FileText,
  HelpCircle,
  Database,
  Eye,
  EyeOff,
  Search,
} from "lucide-react";
import {
  ExcelImportRow,
  ExcelImportValidationResult,
  Registration,
  RegistrationStats,
} from "@/types/registration";
import {
  validateExcelImportAction,
  processExcelImportAction,
  getStoredImportSummaryAction,
} from "@/lib/registrations/actions";
import type { PersistenceStatus } from "@/lib/persistence/cloud-store";
import { DatabaseResetPanel } from "@/components/settings/database-reset-panel";

export default function ExcelImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<ExcelImportValidationResult | null>(null);
  const [activeReviewTab, setActiveReviewTab] = useState<"ALL" | "VALID" | "EXISTING" | "DUPLICATES" | "INVALID">("ALL");

  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<{
    success: boolean;
    importedCount: number;
    failedCount: number;
    createdRegistrationCodes: string[];
    error?: string;
    persistenceWarning?: string;
  } | null>(null);

  // Stored / Imported Database Viewer (survives page refresh when Supabase is online)
  const [showStoredData, setShowStoredData] = useState(true);
  const [storedLoading, setStoredLoading] = useState(true);
  const [storedRows, setStoredRows] = useState<Registration[]>([]);
  const [storedTotal, setStoredTotal] = useState(0);
  const [storedPage, setStoredPage] = useState(1);
  const [storedTotalPages, setStoredTotalPages] = useState(1);
  const [storedQuery, setStoredQuery] = useState("");
  const [storedStats, setStoredStats] = useState<RegistrationStats | null>(null);
  const [persistence, setPersistence] = useState<PersistenceStatus | null>(null);

  const loadStoredData = useCallback(async (pageNum: number, searchQ: string) => {
    setStoredLoading(true);
    try {
      const res = await getStoredImportSummaryAction({
        query: searchQ.trim() || undefined,
        page: pageNum,
        pageSize: 10,
      });
      setStoredRows(res.registrations);
      setStoredTotal(res.total);
      setStoredPage(res.page);
      setStoredTotalPages(res.totalPages);
      setStoredStats(res.stats);
      setPersistence(res.persistence);
    } catch (err) {
      console.error("Failed to load stored registrations:", err);
    } finally {
      setStoredLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadStoredData(storedPage, storedQuery);
    }, 200);
    return () => clearTimeout(timer);
  }, [storedPage, storedQuery, loadStoredData]);

  // 1. GENERATE & DOWNLOAD EXCEL TEMPLATE
  const handleDownloadTemplate = () => {
    const headers = [
      "Student Name",
      "Institution Name",
      "Branch Name",
      "Institution Type",
      "Class",
      "Section",
      "Parent / Guardian Name",
      "Parent Phone",
      "Institution Contact Number",
      "Competition Name",
      "Registration Type",
    ];

    const sampleRows = [
      [
        "Aarav Sharma",
        "Sri Sathya Sai Vidya Vihar",
        "MVP Colony Campus",
        "SCHOOL",
        "10th Grade",
        "A",
        "Srinivasa Sharma",
        "98480 12345",
        "0891 2555555",
        "Bhagavad Gita",
        "PRE_REGISTRATION",
      ],
      [
        "Sneha Patel",
        "Sri Sathya Sai Vidya Vihar",
        "Gajuwaka Campus",
        "SCHOOL",
        "1st Grade",
        "B",
        "Ramesh Patel",
        "98480 54321",
        "0891 2777777",
        "Story Telling",
        "PRE_REGISTRATION",
      ],
      [
        "Divya Teja",
        "Gayatri Vidya Parishad Degree College",
        "Rushikonda Campus",
        "COLLEGE",
        "Degree",
        "B.Com 2nd Yr",
        "Venkata Ramana",
        "98480 13579",
        "0891 2888888",
        "Elocution",
        "PRE_REGISTRATION",
      ],
      [
        "Kavya Nambiar",
        "Timpany School",
        "CBM Compound Main Campus",
        "SCHOOL",
        "5th Grade",
        "A",
        "Suresh Nambiar",
        "98480 56789",
        "0891 2666666",
        "Burrakatha",
        "PRE_REGISTRATION",
      ],
    ];

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);

    // Set column widths
    ws["!cols"] = [
      { wch: 20 },
      { wch: 32 },
      { wch: 24 },
      { wch: 16 },
      { wch: 14 },
      { wch: 10 },
      { wch: 22 },
      { wch: 16 },
      { wch: 22 },
      { wch: 26 },
      { wch: 20 },
    ];

    XLSX.utils.book_append_sheet(wb, ws, "Registrations Template");
    XLSX.writeFile(wb, "Bharatiya_Samskruti_Utsav_Registration_Template.xlsx");
  };

  // 2. PARSE UPLOADED FILE
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;

    setFile(uploadedFile);
    setIsValidating(true);
    setValidationResult(null);
    setExecutionResult(null);

    try {
      const buffer = await uploadedFile.arrayBuffer();
      const wb = XLSX.read(buffer, { type: "array" });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data: any[] = XLSX.utils.sheet_to_json(ws, { defval: "" });

      // Send to Server Action for multi-stage validation
      const valRes = await validateExcelImportAction(data);
      setValidationResult(valRes);
    } catch (err) {
      console.error("Excel parse error", err);
    } finally {
      setIsValidating(false);
    }
  };

  // 3. EXECUTE IMPORT
  const handleExecuteImport = async () => {
    if (!validationResult) return;
    setIsExecuting(true);

    try {
      const res = await processExcelImportAction(validationResult.rows);
      setExecutionResult(res);
      setStoredPage(1);
      await loadStoredData(1, storedQuery);
    } catch (err) {
      console.error(err);
    } finally {
      setIsExecuting(false);
    }
  };

  // 5. DOWNLOAD ERROR REPORT
  const handleDownloadErrorReport = () => {
    if (!validationResult) return;
    const invalidRows = validationResult.rows.filter(
      (r) => r.status === "INVALID" || r.status === "DUPLICATE_REGISTRATION"
    );

    if (invalidRows.length === 0) return;

    const exportData = invalidRows.map((r) => ({
      "Row Number": r.rowNumber,
      "Student Name": r.studentName,
      "Institution": r.institutionName,
      "Class": r.className,
      "Competition": r.competitionName,
      "Validation Status": r.status,
      "Issues / Errors": r.errors.join("; "),
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportData);
    XLSX.utils.book_append_sheet(wb, ws, "Import Errors");
    XLSX.writeFile(wb, `Import_Errors_${Date.now()}.xlsx`);
  };

  // Filtered rows & zero-scroll pagination for review table
  const [reviewPage, setReviewPage] = useState(1);
  const REVIEW_PAGE_SIZE = 10;

  const displayedRows = React.useMemo(() => {
    if (!validationResult) return [];
    if (activeReviewTab === "VALID") {
      return validationResult.rows.filter((r) => r.status === "VALID");
    }
    if (activeReviewTab === "EXISTING") {
      return validationResult.rows.filter((r) => r.status === "EXISTING_STUDENT");
    }
    if (activeReviewTab === "DUPLICATES") {
      return validationResult.rows.filter((r) => r.status === "DUPLICATE_REGISTRATION");
    }
    if (activeReviewTab === "INVALID") {
      return validationResult.rows.filter((r) => r.status === "INVALID");
    }
    return validationResult.rows;
  }, [validationResult, activeReviewTab]);

  const reviewTotalPages = Math.max(1, Math.ceil(displayedRows.length / REVIEW_PAGE_SIZE));
  const safeReviewPage = Math.min(reviewPage, reviewTotalPages);
  const paginatedReviewRows = React.useMemo(
    () =>
      displayedRows.slice(
        (safeReviewPage - 1) * REVIEW_PAGE_SIZE,
        safeReviewPage * REVIEW_PAGE_SIZE
      ),
    [displayedRows, safeReviewPage]
  );

  React.useEffect(() => {
    setReviewPage(1);
  }, [activeReviewTab, validationResult]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
            <Upload className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Bulk Excel Pre-Registration Engine
            </h1>
            <p className="text-sm text-slate-500">
              Upload spreadsheets submitted by schools & colleges with multi-stage validation.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowStoredData((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-800 shadow-2xs transition-all"
          >
            {showStoredData ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showStoredData ? "Hide" : "View"} Imported Data ({storedStats?.totalRegistrations ?? storedTotal})
          </button>
          <button
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-2xs transition-all"
          >
            <Download className="h-4 w-4 text-[#829B91]" />
            Download Excel Template (.xlsx)
          </button>
          <DatabaseResetPanel compact={true} />
        </div>
      </div>

      {/* LIVE DATABASE & PERSISTENCE STATUS BANNER */}
      {persistence && (
        <div
          className={`rounded-xl border p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            persistence.lastError
              ? "bg-rose-50 border-rose-300 text-rose-900"
              : persistence.mode === "EPHEMERAL_MEMORY"
              ? "bg-amber-50 border-amber-300 text-amber-900"
              : "bg-emerald-50/70 border-emerald-200 text-emerald-900"
          }`}
        >
          <div className="flex items-start gap-2.5">
            <Database className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              {persistence.lastError ? (
                <span>
                  <strong>Supabase Sync Failed ({persistence.lastError}):</strong> Data will NOT survive a page refresh until your Supabase project is unpaused / reachable.{" "}
                  <Link href="/settings/database" className="underline font-bold">Check Database Settings</Link>
                </span>
              ) : persistence.mode === "SUPABASE_CLOUD" ? (
                <span>
                  <strong>Supabase Cloud Connected:</strong> Currently holding{" "}
                  <strong>{storedStats?.totalRegistrations ?? 0}</strong> registrations across{" "}
                  <strong>{storedStats?.byInstitution.length ?? 0}</strong> institutions.
                </span>
              ) : persistence.mode === "LOCAL_DISK" ? (
                <span>
                  <strong>Local Disk Storage:</strong> Currently holding{" "}
                  <strong>{storedStats?.totalRegistrations ?? 0}</strong> registrations.
                </span>
              ) : (
                <span>
                  <strong>Temporary Memory Mode:</strong> Connect Supabase credentials so imported rows survive refresh.
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadStoredData(storedPage, storedQuery)}
            disabled={storedLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${storedLoading ? "animate-spin" : ""}`} />
            Refresh DB
          </button>
        </div>
      )}

      {/* STEP 1 & 2: TEMPLATE & UPLOAD BOX */}
      {!validationResult && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Instructions Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-[#829B91]" />
              Import Instructions
            </h3>
            <ul className="text-xs text-slate-600 space-y-2 list-disc list-inside">
              <li>Supports both <strong>akonditrust.com</strong> Excel/CSV exports and the official 11-column template.</li>
              <li>New schools, colleges, and students are automatically created during import.</li>
              <li>Age category is resolved automatically from Class or Age Category column.</li>
              <li>Duplicate registrations for the same competition are flagged and skipped safely.</li>
              <li>Every imported student automatically gets a chest token &amp; <code>NOT_ARRIVED</code> desk status.</li>
            </ul>
            <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
              Uploaded a wrong file? Use <strong>Clear / Reset All Data</strong> at the top-right or in{" "}
              <Link href="/settings/database" className="underline font-semibold text-slate-700">
                Settings → Database
              </Link>
              .
            </div>
          </div>

          {/* Drag & Drop Upload Card */}
          <div className="md:col-span-2 bg-white rounded-2xl border-2 border-dashed border-slate-300 p-8 shadow-xs text-center flex flex-col items-center justify-center space-y-3">
            <div className="h-14 w-14 rounded-2xl bg-[#829B91]/15 text-[#829B91] flex items-center justify-center font-bold">
              <Upload className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Upload Completed Excel Spreadsheet
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Drag and drop your .xlsx or .xls file here, or browse your local file system.
              </p>
            </div>

            <label className="cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#829B91] hover:bg-[#6e837b] shadow-xs transition-all">
              Browse Excel File
              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {isValidating && (
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 animate-pulse">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Parsing & validating multi-stage rows...
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 3: MULTI-STAGE VALIDATION REVIEW SCREEN */}
      {validationResult && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-xs text-slate-500 font-semibold block">Total Rows</span>
              <strong className="text-2xl font-black text-slate-900">
                {validationResult.totalRows}
              </strong>
            </div>

            <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-2xs">
              <span className="text-xs text-emerald-700 font-semibold block">Valid New Entries</span>
              <strong className="text-2xl font-black text-emerald-800">
                {validationResult.validCount}
              </strong>
            </div>

            <div className="bg-white p-4 rounded-xl border border-teal-200 shadow-2xs">
              <span className="text-xs text-teal-700 font-semibold block">Existing Reused</span>
              <strong className="text-2xl font-black text-teal-800">
                {validationResult.existingStudentsCount}
              </strong>
            </div>

            <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-2xs">
              <span className="text-xs text-amber-700 font-semibold block">Duplicate Regs</span>
              <strong className="text-2xl font-black text-amber-800">
                {validationResult.duplicateRegistrationsCount}
              </strong>
            </div>

            <div className="bg-white p-4 rounded-xl border border-rose-200 shadow-2xs">
              <span className="text-xs text-rose-700 font-semibold block">Invalid Rows</span>
              <strong className="text-2xl font-black text-rose-800">
                {validationResult.invalidCount}
              </strong>
            </div>
          </div>

          {/* EXECUTION RESULT BANNER */}
          {executionResult && !executionResult.success && (
            <div className="bg-rose-50 border-2 border-rose-400 rounded-2xl p-6 shadow-md space-y-2">
              <div className="flex items-center gap-3">
                <XCircle className="h-7 w-7 text-rose-600 shrink-0" />
                <div>
                  <h3 className="text-base font-bold text-rose-900">Import Failed</h3>
                  <p className="text-xs text-rose-700">
                    {executionResult.error || "Unable to complete Excel import. Please verify your permissions."}
                  </p>
                </div>
              </div>
            </div>
          )}

          {executionResult && executionResult.success && (
            <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-6 shadow-md space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-emerald-900">
                      Import Executed Successfully!
                    </h3>
                    <p className="text-xs text-emerald-700">
                      {executionResult.importedCount} pre-registrations created with sequential chest tokens.{" "}
                      {executionResult.failedCount} rows skipped.
                    </p>
                    {executionResult.persistenceWarning && (
                      <p className="mt-1.5 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                        Warning — Not Saved to Cloud DB: {executionResult.persistenceWarning}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    href="/registrations/pre"
                    className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs"
                  >
                    Open Pre-Registration Desk →
                  </Link>
                  <Link
                    href="/registrations"
                    className="px-4 py-2 text-xs font-bold rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-800 shadow-xs"
                  >
                    View Directory
                  </Link>
                </div>
              </div>

              {executionResult.createdRegistrationCodes.length > 0 && (
                <div className="p-3 bg-white rounded-lg border border-emerald-200 text-xs">
                  <span className="font-semibold text-slate-700 block mb-1">Generated Registration IDs:</span>
                  <div className="flex flex-wrap gap-1 font-mono font-bold text-emerald-800">
                    {executionResult.createdRegistrationCodes.map((code) => (
                      <span key={code} className="px-2 py-0.5 rounded bg-emerald-100">
                        {code}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Validation Review Toolbar & Tabs */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setActiveReviewTab("ALL")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    activeReviewTab === "ALL"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  All Rows ({validationResult.totalRows})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveReviewTab("VALID")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    activeReviewTab === "VALID"
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  Valid ({validationResult.validCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveReviewTab("EXISTING")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    activeReviewTab === "EXISTING"
                      ? "bg-teal-600 text-white"
                      : "bg-teal-50 text-teal-800 hover:bg-teal-100"
                  }`}
                >
                  Existing Students ({validationResult.existingStudentsCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveReviewTab("DUPLICATES")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    activeReviewTab === "DUPLICATES"
                      ? "bg-amber-600 text-white"
                      : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                  }`}
                >
                  Duplicate Regs ({validationResult.duplicateRegistrationsCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveReviewTab("INVALID")}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    activeReviewTab === "INVALID"
                      ? "bg-rose-600 text-white"
                      : "bg-rose-50 text-rose-800 hover:bg-rose-100"
                  }`}
                >
                  Invalid ({validationResult.invalidCount})
                </button>
              </div>

              <div className="flex items-center gap-2">
                {(validationResult.invalidCount > 0 ||
                  validationResult.duplicateRegistrationsCount > 0) && (
                  <button
                    type="button"
                    onClick={handleDownloadErrorReport}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Error Report (.xlsx)
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setValidationResult(null);
                    setFile(null);
                    setExecutionResult(null);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                >
                  Upload Another File
                </button>
              </div>
            </div>

            {/* Review Data Table (Zero Horizontal & Vertical Scroll) */}
            {displayedRows.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No rows in this validation category.
              </div>
            ) : (
              <>
                {/* Mobile / Tablet Cards */}
                <div className="lg:hidden divide-y divide-slate-100">
                  {paginatedReviewRows.map((row) => (
                    <div
                      key={row.rowNumber}
                      className={`p-3.5 space-y-1.5 text-xs ${
                        row.status === "DUPLICATE_REGISTRATION"
                          ? "bg-amber-50/40"
                          : row.status === "INVALID"
                          ? "bg-rose-50/40"
                          : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-slate-500">
                          Row #{row.rowNumber}
                        </span>
                        {row.status === "VALID" && (
                          <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800">
                            Valid
                          </span>
                        )}
                        {row.status === "EXISTING_STUDENT" && (
                          <span className="px-2 py-0.5 rounded-full font-bold bg-teal-100 text-teal-800">
                            Reused Student
                          </span>
                        )}
                        {row.status === "DUPLICATE_REGISTRATION" && (
                          <span className="px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-800">
                            Duplicate Reg
                          </span>
                        )}
                        {row.status === "INVALID" && (
                          <span className="px-2 py-0.5 rounded-full font-bold bg-rose-100 text-rose-800">
                            Invalid
                          </span>
                        )}
                      </div>
                      <div className="font-bold text-slate-900 break-words">
                        {row.studentName || <span className="text-rose-500">Missing Student Name</span>}
                        {row.className ? ` • ${row.className}` : ""}
                      </div>
                      <div className="text-slate-600 break-words">
                        {row.institutionName}
                        {row.branchName && ` (${row.branchName})`}
                      </div>
                      <div className="font-medium text-slate-800 break-words">
                        {row.competitionName}
                      </div>
                      <div>
                        {row.errors.length > 0 ? (
                          <span className="text-rose-600 font-medium break-words">
                            {row.errors.join("; ")}
                          </span>
                        ) : row.status === "EXISTING_STUDENT" ? (
                          <span className="text-teal-700 break-words">
                            Reusing existing master profile ({row.matchedStudentId})
                          </span>
                        ) : (
                          <span className="text-emerald-700">Ready to import</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Fixed-Width Table */}
                <div className="hidden lg:block">
                  <table className="w-full table-fixed text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600 uppercase border-b">
                      <tr>
                        <th className="py-2.5 px-3 w-[8%]">Row</th>
                        <th className="py-2.5 px-3 w-[20%]">Student & Class</th>
                        <th className="py-2.5 px-3 w-[22%]">Institution</th>
                        <th className="py-2.5 px-3 w-[18%]">Competition</th>
                        <th className="py-2.5 px-3 w-[12%]">Status</th>
                        <th className="py-2.5 px-3 w-[20%]">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedReviewRows.map((row) => (
                        <tr
                          key={row.rowNumber}
                          className={`hover:bg-slate-50/80 ${
                            row.status === "DUPLICATE_REGISTRATION"
                              ? "bg-amber-50/30"
                              : row.status === "INVALID"
                              ? "bg-rose-50/30"
                              : ""
                          }`}
                        >
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-500">
                            {row.rowNumber}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-900 break-words">
                              {row.studentName || <span className="text-rose-500">Missing</span>}
                            </div>
                            {row.className && (
                              <div className="text-[11px] text-slate-500">{row.className}</div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 break-words">
                            {row.institutionName}
                            {row.branchName && ` (${row.branchName})`}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-slate-800 break-words">
                            {row.competitionName}
                          </td>
                          <td className="py-2.5 px-3">
                            {row.status === "VALID" && (
                              <span className="inline-block px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800">
                                Valid
                              </span>
                            )}
                            {row.status === "EXISTING_STUDENT" && (
                              <span className="inline-block px-2 py-0.5 rounded-full font-bold bg-teal-100 text-teal-800">
                                Reused
                              </span>
                            )}
                            {row.status === "DUPLICATE_REGISTRATION" && (
                              <span className="inline-block px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-800">
                                Duplicate
                              </span>
                            )}
                            {row.status === "INVALID" && (
                              <span className="inline-block px-2 py-0.5 rounded-full font-bold bg-rose-100 text-rose-800">
                                Invalid
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 break-words">
                            {row.errors.length > 0 ? (
                              <span className="text-rose-600 font-medium">
                                {row.errors.join("; ")}
                              </span>
                            ) : row.status === "EXISTING_STUDENT" ? (
                              <span className="text-teal-700">
                                Reusing master ({row.matchedStudentId})
                              </span>
                            ) : (
                              <span className="text-emerald-700">Ready to import</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Review Pagination Footer */}
                {reviewTotalPages > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 text-xs text-slate-600">
                    <span>
                      Rows{" "}
                      <strong className="text-slate-900">
                        {(safeReviewPage - 1) * REVIEW_PAGE_SIZE + 1}
                      </strong>
                      –
                      <strong className="text-slate-900">
                        {Math.min(safeReviewPage * REVIEW_PAGE_SIZE, displayedRows.length)}
                      </strong>{" "}
                      of <strong className="text-slate-900">{displayedRows.length}</strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeReviewPage <= 1}
                        onClick={() => setReviewPage((p) => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <span className="px-2 font-mono font-bold text-slate-800">
                        {safeReviewPage} / {reviewTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeReviewPage >= reviewTotalPages}
                        onClick={() => setReviewPage((p) => Math.min(reviewTotalPages, p + 1))}
                        className="px-2.5 py-1 rounded border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Bottom Execution Action Bar */}
            {!executionResult && (
              <div className="p-4 bg-slate-50 border-t flex flex-col md:flex-row items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  Import will safely process all{" "}
                  <strong>
                    {validationResult.validCount + validationResult.existingStudentsCount}
                  </strong>{" "}
                  valid records in an atomic transaction. Invalid and duplicate rows will be safely excluded.
                </p>

                <button
                  type="button"
                  disabled={
                    validationResult.validCount + validationResult.existingStudentsCount === 0 ||
                    isExecuting
                  }
                  onClick={handleExecuteImport}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-40 disabled:cursor-not-allowed shadow-md transition-all shrink-0"
                >
                  {isExecuting ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Executing Transaction...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Confirm & Execute Import (
                      {validationResult.validCount + validationResult.existingStudentsCount} Records)
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ALREADY IMPORTED / STORED REGISTRATIONS PANEL (VISIBLE AFTER REFRESH) */}
      {showStoredData && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Database className="h-4 w-4 text-teal-700" />
                Imported Data Currently Stored ({storedTotal})
              </h2>
              <p className="text-xs text-slate-500">
                Persisted registrations loaded from the database (remains visible across refreshes).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={storedQuery}
                  onChange={(e) => {
                    setStoredQuery(e.target.value);
                    setStoredPage(1);
                  }}
                  placeholder="Search name, school, token..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg w-44 sm:w-52 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <Link
                href="/registrations/pre"
                className="px-3 py-1.5 text-xs font-bold rounded-lg bg-slate-900 text-white hover:bg-slate-800 shrink-0"
              >
                Pre-Reg Desk
              </Link>
            </div>
          </div>

          {storedLoading && storedRows.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Loading stored registrations...
            </div>
          ) : storedRows.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-slate-500">
              {storedQuery
                ? "No imported registrations match your search."
                : "No imported registrations are currently stored in the database."}
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="lg:hidden divide-y divide-slate-100">
                {storedRows.map((reg) => {
                  const primaryStudent = reg.students?.[0];
                  const studentDisplayName =
                    primaryStudent?.student_name || reg.team?.team_name || "Participant";
                  const classDisplay = primaryStudent?.class_name || reg.category_name;
                  return (
                    <div key={reg.id} className="p-3.5 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-[#800000] bg-amber-100/70 px-2 py-0.5 rounded">
                          {reg.token_number || reg.registration_code}
                        </span>
                        <span className="font-semibold text-slate-500">
                          Day {reg.event_day} • {reg.registration_type === "PRE_REGISTRATION" ? "Pre-Reg" : "Spot"}
                        </span>
                      </div>
                      <div className="font-bold text-slate-900 break-words">
                        {studentDisplayName}{" "}
                        <span className="font-normal text-slate-500">({classDisplay})</span>
                      </div>
                      <div className="text-slate-600 break-words">{reg.institution_name}</div>
                      <div className="font-medium text-teal-800 break-words">
                        {reg.competition_name_english}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Fixed-Width Table */}
              <div className="hidden lg:block">
                <table className="w-full table-fixed text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600 uppercase border-b">
                    <tr>
                      <th className="py-2.5 px-3 w-[16%]">Token / Reg ID</th>
                      <th className="py-2.5 px-3 w-[25%]">Student &amp; Class</th>
                      <th className="py-2.5 px-3 w-[25%]">Institution</th>
                      <th className="py-2.5 px-3 w-[22%]">Competition &amp; Day</th>
                      <th className="py-2.5 px-3 w-[12%]">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {storedRows.map((reg) => {
                      const primaryStudent = reg.students?.[0];
                      const studentDisplayName =
                        primaryStudent?.student_name || reg.team?.team_name || "Participant";
                      const classDisplay = primaryStudent?.class_name || reg.category_name;
                      return (
                        <tr key={reg.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-mono">
                            <div className="font-bold text-[#800000]">
                              {reg.token_number || "—"}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {reg.registration_code}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-900 break-words">
                              {studentDisplayName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {classDisplay} • {reg.category_name}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 break-words">
                            {reg.institution_name}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-slate-800 break-words">
                              {reg.competition_name_english}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Day {reg.event_day} • {reg.venue_name || "Assigned Venue"}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                              {reg.attendance_status || reg.registration_status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {storedTotalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 text-xs text-slate-600">
                  <span>
                    Page <strong className="text-slate-900">{storedPage}</strong> of{" "}
                    <strong className="text-slate-900">{storedTotalPages}</strong> ({storedTotal} total)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={storedPage <= 1 || storedLoading}
                      onClick={() => setStoredPage((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={storedPage >= storedTotalPages || storedLoading}
                      onClick={() => setStoredPage((p) => Math.min(storedTotalPages, p + 1))}
                      className="px-2.5 py-1 rounded border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
