"use server";

import {
  AnalyticsOverviewStats,
  InstitutionReportItem,
  StudentReportItem,
  RegistrationReportItem,
  CompetitionReportItem,
  DayWiseReportItem,
  CategoryWiseReportItem,
  TeacherReportItem,
  TeamReportItem,
  VenueScheduleReportItem,
  CutoffAnalyticsReportItem,
  ReportFilterParams,
  ExportDatasetType,
  ExportFormatType,
} from "@/types/reports";
import {
  getAnalyticsOverviewStats,
  getInstitutionAnalyticsReport,
  getStudentAnalyticsReport,
  getRegistrationAnalyticsReport,
  getCompetitionAnalyticsReport,
  getDayWiseAnalyticsReport,
  getCategoryWiseAnalyticsReport,
  getTeacherAnalyticsReport,
  getTeamAnalyticsReport,
  getVenueScheduleAnalyticsReport,
  getCutoffAnalyticsReport,
  generateExportData,
} from "@/lib/reports/store";
import { getCurrentUser } from "@/lib/auth/server";
import { hasPermission } from "@/lib/auth/permissions";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";

/**
 * Server Action: Get Main Analytics Overview Statistics
 */
export async function getAnalyticsOverviewStatsAction(): Promise<AnalyticsOverviewStats> {
  await ensureAppStateHydrated();
  return getAnalyticsOverviewStats();
}

/**
 * Server Action: Get Institution Analytics Reports
 */
export async function getInstitutionAnalyticsReportAction(params: ReportFilterParams = {}) {
  await ensureAppStateHydrated();
  return getInstitutionAnalyticsReport(params);
}

/**
 * Server Action: Get Student Analytics Reports
 */
export async function getStudentAnalyticsReportAction(params: ReportFilterParams = {}) {
  await ensureAppStateHydrated();
  return getStudentAnalyticsReport(params);
}

/**
 * Server Action: Get Registration Analytics Reports
 */
export async function getRegistrationAnalyticsReportAction(params: ReportFilterParams = {}) {
  await ensureAppStateHydrated();
  return getRegistrationAnalyticsReport(params);
}

/**
 * Server Action: Get Competition Analytics Reports
 */
export async function getCompetitionAnalyticsReportAction(params: ReportFilterParams = {}) {
  await ensureAppStateHydrated();
  return getCompetitionAnalyticsReport(params);
}

/**
 * Server Action: Get Day-Wise Analytics Reports
 */
export async function getDayWiseAnalyticsReportAction(): Promise<DayWiseReportItem[]> {
  await ensureAppStateHydrated();
  return getDayWiseAnalyticsReport();
}

/**
 * Server Action: Get Category-Wise Analytics Reports
 */
export async function getCategoryWiseAnalyticsReportAction(): Promise<CategoryWiseReportItem[]> {
  await ensureAppStateHydrated();
  return getCategoryWiseAnalyticsReport();
}

/**
 * Server Action: Get Teacher Analytics Reports
 */
export async function getTeacherAnalyticsReportAction(params: ReportFilterParams = {}) {
  await ensureAppStateHydrated();
  return getTeacherAnalyticsReport(params);
}

/**
 * Server Action: Get Team / Troupe Analytics Reports
 */
export async function getTeamAnalyticsReportAction(params: ReportFilterParams = {}) {
  await ensureAppStateHydrated();
  return getTeamAnalyticsReport(params);
}

/**
 * Server Action: Get Venue and Schedule Analytics Reports
 */
export async function getVenueScheduleAnalyticsReportAction() {
  await ensureAppStateHydrated();
  return getVenueScheduleAnalyticsReport();
}

/**
 * Server Action: Get Cutoff Analytics Reports
 */
export async function getCutoffAnalyticsReportAction() {
  await ensureAppStateHydrated();
  return getCutoffAnalyticsReport();
}

/**
 * Server Action: Export Dataset
 */
export async function exportDatasetAction(
  datasetType: ExportDatasetType,
  format: ExportFormatType
): Promise<{
  success: boolean;
  filename?: string;
  sheetName?: string;
  title?: string;
  headers?: string[];
  rows?: (string | number)[][];
  csvContent?: string;
  error?: string;
}> {
  await ensureAppStateHydrated();
  const user = await getCurrentUser();
  const canViewPhone = user ? user.role === "super_admin" || user.role === "admin" : false;

  const exportData = generateExportData(datasetType, canViewPhone);

  if (format === "CSV") {
    const csvRows = [exportData.headers.map((h) => `"${h}"`).join(",")];
    for (const r of exportData.rows) {
      csvRows.push(
        r
          .map((val) => {
            if (typeof val === "string") {
              return `"${val.replace(/"/g, '""')}"`;
            }
            return val;
          })
          .join(",")
      );
    }
    return {
      success: true,
      filename: `${exportData.filename}.csv`,
      title: exportData.title,
      csvContent: csvRows.join("\n"),
    };
  }

  return {
    success: true,
    filename: `${exportData.filename}.xlsx`,
    sheetName: exportData.sheetName,
    title: exportData.title,
    headers: exportData.headers,
    rows: exportData.rows,
  };
}
