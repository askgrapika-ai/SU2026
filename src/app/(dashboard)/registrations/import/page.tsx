"use client";

import React, { useState } from "react";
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
} from "lucide-react";
import {
  ExcelImportRow,
  ExcelImportValidationResult,
} from "@/types/registration";
import {
  validateExcelImportAction,
  processExcelImportAction,
} from "@/lib/registrations/actions";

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
  } | null>(null);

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

  // 3. LOAD DEMO BATCH (For quick testing)
  const handleLoadDemoBatch = async () => {
    setIsValidating(true);
    setValidationResult(null);
    setExecutionResult(null);

    const demoRows = [
      {
        "Student Name": "Aarav Sharma",
        "Institution Name": "Sri Sathya Sai Vidya Vihar",
        "Branch Name": "MVP Colony Campus",
        "Institution Type": "SCHOOL",
        "Class": "10th Grade",
        "Section": "A",
        "Parent / Guardian Name": "Srinivasa Sharma",
        "Parent Phone": "98480 12345",
        "Institution Contact Number": "0891 2555555",
        "Competition Name": "Retro Indian Dressing (80's)",
        "Registration Type": "PRE_REGISTRATION",
      },
      {
        "Student Name": "Tanvi Kulkarni",
        "Institution Name": "Little Angels School",
        "Branch Name": "Sector 9 Campus",
        "Institution Type": "SCHOOL",
        "Class": "7th Grade",
        "Section": "B",
        "Parent / Guardian Name": "Makarand Kulkarni",
        "Parent Phone": "98480 67890",
        "Institution Contact Number": "0891 2777777",
        "Competition Name": "Bharatiya Vignana Vaibhavam",
        "Registration Type": "PRE_REGISTRATION",
      },
      {
        "Student Name": "Aditya Iyer",
        "Institution Name": "Delhi Public School",
        "Branch Name": "Steel Plant Campus",
        "Institution Type": "SCHOOL",
        "Class": "9th Grade",
        "Section": "A",
        "Parent / Guardian Name": "Venkatesh Iyer",
        "Parent Phone": "98480 78901",
        "Institution Contact Number": "0891 2333333",
        "Competition Name": "Ramayanam",
        "Registration Type": "PRE_REGISTRATION",
      },
      {
        // INTENTIONAL DUPLICATE TEST ROW
        "Student Name": "Aarav Sharma",
        "Institution Name": "Sri Sathya Sai Vidya Vihar",
        "Branch Name": "MVP Colony Campus",
        "Institution Type": "SCHOOL",
        "Class": "10th Grade",
        "Section": "A",
        "Parent / Guardian Name": "Srinivasa Sharma",
        "Parent Phone": "98480 12345",
        "Institution Contact Number": "0891 2555555",
        "Competition Name": "Bhagavad Gita", // Conflicting registration exists
        "Registration Type": "PRE_REGISTRATION",
      },
      {
        // INTENTIONAL INVALID ROW (Missing required phone)
        "Student Name": "Pooja Varma",
        "Institution Name": "Unknown Academy",
        "Branch Name": "",
        "Institution Type": "SCHOOL",
        "Class": "8th Grade",
        "Section": "",
        "Parent / Guardian Name": "",
        "Parent Phone": "",
        "Institution Contact Number": "",
        "Competition Name": "Bhagavad Gita",
        "Registration Type": "PRE_REGISTRATION",
      },
    ];

    const valRes = await validateExcelImportAction(demoRows);
    setValidationResult(valRes);
    setIsValidating(false);
  };

  // 4. EXECUTE IMPORT
  const handleExecuteImport = async () => {
    if (!validationResult) return;
    setIsExecuting(true);

    try {
      const res = await processExcelImportAction(validationResult.rows);
      setExecutionResult(res);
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

  // Filtered rows for review table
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

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-2xs transition-all"
          >
            <Download className="h-4 w-4 text-[#829B91]" />
            Download Excel Template (.xlsx)
          </button>
        </div>
      </div>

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
            <div className="pt-2">
              <button
                type="button"
                onClick={handleLoadDemoBatch}
                className="w-full py-2 text-xs font-semibold rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200 transition-all text-center block"
              >
                Load Pre-configured Demo Batch (5 Rows)
              </button>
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

            {/* Review Data Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600 uppercase border-b">
                  <tr>
                    <th className="py-2.5 px-3">Row #</th>
                    <th className="py-2.5 px-3">Student Name</th>
                    <th className="py-2.5 px-3">Institution</th>
                    <th className="py-2.5 px-3">Class</th>
                    <th className="py-2.5 px-3">Competition</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Validation Issues / Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayedRows.map((row) => (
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
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {row.studentName || <span className="text-rose-500">Missing</span>}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {row.institutionName}
                        {row.branchName && ` (${row.branchName})`}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{row.className}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-800">
                        {row.competitionName}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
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
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {row.errors.length > 0 ? (
                          <span className="text-rose-600 font-medium">
                            {row.errors.join("; ")}
                          </span>
                        ) : row.status === "EXISTING_STUDENT" ? (
                          <span className="text-teal-700">
                            Reusing existing master profile ({row.matchedStudentId})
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
    </div>
  );
}
