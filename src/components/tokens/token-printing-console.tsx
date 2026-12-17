"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Printer,
  Search,
  SlidersHorizontal,
  Ticket,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getTokenPrintDataAction } from "@/lib/tokens/actions";
import {
  getTokenPrintSettingsAction,
  recordTokenPrintJobAction,
  updateTokenSettingsAction,
} from "@/lib/tokens/management-actions";
import { TokenPrintData, TokenPrintRecord } from "@/types/token-printing";

type SortKey =
  | "tokenNumber"
  | "participantName"
  | "registrationCode"
  | "competitionNameEnglish"
  | "categoryName"
  | "eventDay"
  | "venueName";

type PaperWidth = 58 | 80;
type CompetitionLanguage = "english" | "telugu" | "both";

interface ThermalSettings {
  paperWidth: PaperWidth;
  textSize: number;
  tokenNumberSize: number;
  ticketSpacing: number;
  showVenue: boolean;
  showOrganizer: boolean;
  competitionLanguage: CompetitionLanguage;
}

const DEFAULT_SETTINGS: ThermalSettings = {
  paperWidth: 80,
  textSize: 9,
  tokenNumberSize: 38,
  ticketSpacing: 2,
  showVenue: true,
  showOrganizer: true,
  competitionLanguage: "both",
};
const PAGE_SIZE = 25;
const PRINT_BATCH_SIZE = 20;

function uniqueRecords(records: TokenPrintRecord[]): TokenPrintRecord[] {
  return Array.from(new Map(records.map((record) => [record.recordId, record])).values());
}

function getCompetitionLabel(
  record: TokenPrintRecord,
  language: CompetitionLanguage
): string {
  const english = record.competitionNameEnglish.trim();
  const telugu = record.competitionNameTelugu.trim();
  if (language === "english") return english || telugu;
  if (language === "telugu") return telugu || english;
  if (english && telugu && english !== telugu) return `${english} / ${telugu}`;
  return english || telugu;
}

function getTokenCount(records: TokenPrintRecord[]): number {
  return new Set(records.map((record) => `${record.registrationId}:${record.tokenNumber}`)).size;
}

function ThermalTicket({
  record,
  settings,
}: {
  record: TokenPrintRecord;
  settings: ThermalSettings;
}) {
  const competitionLabel = getCompetitionLabel(record, settings.competitionLanguage);
  const printableWidth = settings.paperWidth - 8;
  const fittedTokenSize = Math.max(
    12,
    Math.min(
      settings.tokenNumberSize,
      (printableWidth * 2.8346) / Math.max(5, record.tokenNumber.length * 0.62)
    )
  );

  return (
    <article
      className="thermal-ticket"
      style={{
        width: `${settings.paperWidth}mm`,
        paddingBottom: `${settings.ticketSpacing + 2}mm`,
        fontSize: `${settings.textSize}pt`,
      }}
    >
      <div className="thermal-title">BHARATIYA SAMSKRUTI UTSAV – 2026</div>
      <div className="thermal-separator" />
      <div className="thermal-field">
        <span className="thermal-label">Competition:</span>
        <span className="thermal-value thermal-competition">{competitionLabel}</span>
      </div>
      <div className="thermal-field">
        <span className="thermal-label">Participant:</span>
        <span className="thermal-value thermal-participant">{record.participantName}</span>
      </div>
      <div className="thermal-field">
        <span className="thermal-label">Category:</span>
        <span className="thermal-value">{record.categoryName}</span>
      </div>
      <div className="thermal-field">
        <span className="thermal-label">Event:</span>
        <span className="thermal-value">Day {record.eventDay} · {record.eventDate}</span>
      </div>
      {settings.showVenue && record.venueName && (
        <div className="thermal-field">
          <span className="thermal-label">Venue:</span>
          <span className="thermal-value">{record.venueName}</span>
        </div>
      )}
      <div className="thermal-token-label">TOKEN NUMBER</div>
      <div className="thermal-token-number" style={{ fontSize: `${fittedTokenSize}pt` }}>
        {record.tokenNumber}
      </div>
      {settings.showOrganizer && (
        <>
          <div className="thermal-separator" />
          <div className="thermal-organizer">
            Organizer: Akondi Simhachalam Services Trust
          </div>
        </>
      )}
    </article>
  );
}

function ThermalTickets({
  records,
  settings,
}: {
  records: TokenPrintRecord[];
  settings: ThermalSettings;
}) {
  return (
    <div className="thermal-ticket-list">
      {records.map((record) => (
        <ThermalTicket key={record.recordId} record={record} settings={settings} />
      ))}
    </div>
  );
}

export function TokenPrintingConsole() {
  const [data, setData] = useState<TokenPrintData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [eventDay, setEventDay] = useState("ALL");
  const [competitionId, setCompetitionId] = useState("ALL");
  const [categoryId, setCategoryId] = useState("ALL");
  const [participantQuery, setParticipantQuery] = useState("");
  const [tokenQuery, setTokenQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("tokenNumber");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [settings, setSettings] = useState<ThermalSettings>(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [canConfigureSettings, setCanConfigureSettings] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [previewRecords, setPreviewRecords] = useState<TokenPrintRecord[] | null>(null);
  const [confirmationRecords, setConfirmationRecords] = useState<TokenPrintRecord[] | null>(null);
  const [printJobRecords, setPrintJobRecords] = useState<TokenPrintRecord[]>([]);
  const [printBatch, setPrintBatch] = useState<TokenPrintRecord[] | null>(null);
  const [batchIndex, setBatchIndex] = useState(0);
  const [batchComplete, setBatchComplete] = useState(false);
  const [jobComplete, setJobComplete] = useState(false);
  const [recordingPrintJob, setRecordingPrintJob] = useState(false);
  const [printJobError, setPrintJobError] = useState("");

  useEffect(() => {
    let active = true;
    getTokenPrintDataAction()
      .then((result) => {
        if (!active) return;
        if (result.success) setData(result.data);
        else setLoadError(result.error);
      })
      .catch((error: unknown) => {
        console.error("Token printing data load failed:", error);
        if (active) setLoadError("Failed to load assigned participant tokens.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getTokenPrintSettingsAction()
      .then((result) => {
        if (!active) return;
        if (result.success) {
          setSettings(result.settings);
          setCanConfigureSettings(result.canConfigure);
        } else {
          setSettingsError(result.error);
        }
      })
      .catch((error: unknown) => {
        console.error("Failed to load token print settings:", error);
        if (active) setSettingsError("Saved print settings could not be loaded.");
      })
      .finally(() => {
        if (active) setSettingsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!settingsLoaded || !canConfigureSettings) return;
    const timer = window.setTimeout(() => {
      updateTokenSettingsAction(settings)
        .then((result) => {
          if (result.success) setSettingsError("");
          else setSettingsError(result.error);
        })
        .catch((error: unknown) => {
          console.error("Failed to save token print settings:", error);
          setSettingsError("Print settings could not be saved.");
        });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [settings, settingsLoaded, canConfigureSettings]);

  const filteredRecords = useMemo(() => {
    const participant = participantQuery.trim().toLocaleLowerCase();
    const token = tokenQuery.trim().toLocaleLowerCase();
    const filtered = (data?.records || []).filter((record) => {
      const selectedCompetition = data?.options.competitions.find(
        (competition) => competition.id === competitionId
      );
      return (
        (eventDay === "ALL" || record.eventDay === Number(eventDay)) &&
        (competitionId === "ALL" ||
          record.competitionId === competitionId ||
          record.competitionCode === selectedCompetition?.code) &&
        (categoryId === "ALL" ||
          record.categoryId === categoryId ||
          data?.options.categories.some(
            (category) => category.id === categoryId && category.name === record.categoryName
          )) &&
        (!participant || record.participantName.toLocaleLowerCase().includes(participant)) &&
        (!token || record.tokenNumber.toLocaleLowerCase().includes(token))
      );
    });
    return filtered.sort((a, b) => {
      const left = a[sortKey];
      const right = b[sortKey];
      const comparison =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).localeCompare(String(right), undefined, {
              numeric: true,
              sensitivity: "base",
            });
      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [
    categoryId,
    competitionId,
    data,
    eventDay,
    participantQuery,
    sortDirection,
    sortKey,
    tokenQuery,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const pageRecords = filteredRecords.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );
  const selectedRecords = uniqueRecords(
    (data?.records || []).filter((record) => selectedIds.has(record.recordId))
  );
  const effectivePreviewRecords = previewRecords ? uniqueRecords(previewRecords) : [];
  const batchCount = Math.ceil(printJobRecords.length / PRINT_BATCH_SIZE);
  const currentBatchNumber = batchIndex + 1;
  const remainingBatch = printJobRecords.slice(
    (batchIndex + 1) * PRINT_BATCH_SIZE,
    (batchIndex + 2) * PRINT_BATCH_SIZE
  );
  const confirmationRecordsUnique = confirmationRecords
    ? uniqueRecords(confirmationRecords)
    : [];

  useEffect(() => {
    setCurrentPage(1);
  }, [eventDay, competitionId, categoryId, participantQuery, tokenQuery, sortKey, sortDirection]);

  useEffect(() => {
    if (!printBatch) return;
    const handleAfterPrint = () => setBatchComplete(true);
    window.addEventListener("afterprint", handleAfterPrint, { once: true });
    window.print();
    return () => window.removeEventListener("afterprint", handleAfterPrint);
  }, [printBatch]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDirection((current) => current === "asc" ? "desc" : "asc");
    else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const toggleSelection = (id: string) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      filteredRecords.forEach((record) => next.add(record.recordId));
      return next;
    });
  };

  const deselectAllFiltered = () => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      filteredRecords.forEach((record) => next.delete(record.recordId));
      return next;
    });
  };

  const requestPrint = (records: TokenPrintRecord[]) => {
    const unique = uniqueRecords(records);
    if (unique.length) {
      setPrintJobError("");
      setPreviewRecords(unique.slice(0, 3));
      setConfirmationRecords(unique);
    }
  };

  const confirmPrint = async () => {
    if (!confirmationRecordsUnique.length) return;
    setRecordingPrintJob(true);
    setPrintJobError("");
    try {
      const result = await recordTokenPrintJobAction({
        printType: "ORIGINAL",
        records: confirmationRecordsUnique.map((record) => ({
          recordId: record.recordId,
          registrationId: record.registrationId,
          tokenNumber: record.tokenNumber,
        })),
      });
      if (!result.success) {
        setPrintJobError(result.error);
        return;
      }
    } catch (error) {
      console.error("Failed to record token print request:", error);
      setPrintJobError("The print request could not be recorded. Nothing was sent to the printer.");
      return;
    } finally {
      setRecordingPrintJob(false);
    }
    setPrintJobRecords(confirmationRecordsUnique);
    setBatchIndex(0);
    setBatchComplete(false);
    setJobComplete(false);
    setPrintBatch(confirmationRecordsUnique.slice(0, PRINT_BATCH_SIZE));
    setConfirmationRecords(null);
  };

  const continuePrintJob = () => {
    setBatchComplete(false);
    if (remainingBatch.length) {
      setBatchIndex((current) => current + 1);
      setPrintBatch(remainingBatch);
    } else {
      setPrintBatch(null);
      setJobComplete(true);
    }
  };

  const endPrintJob = () => {
    setPrintBatch(null);
    setPrintJobRecords([]);
    setBatchComplete(false);
    setJobComplete(false);
    setBatchIndex(0);
  };

  const clearFilters = () => {
    setEventDay("ALL");
    setCompetitionId("ALL");
    setCategoryId("ALL");
    setParticipantQuery("");
    setTokenQuery("");
  };

  const updateNumericSetting = (
    key: "textSize" | "tokenNumberSize" | "ticketSpacing",
    rawValue: string,
    minimum: number,
    maximum: number
  ) => {
    const value = Number(rawValue);
    if (Number.isFinite(value)) {
      setSettings((current) => ({
        ...current,
        [key]: Math.min(maximum, Math.max(minimum, value)),
      }));
    }
  };

  const renderSortHeader = (label: string, key: SortKey) => (
    <button
      type="button"
      className="inline-flex items-center gap-1 font-semibold hover:text-[#315B49]"
      onClick={() => toggleSort(key)}
    >
      {label}
      {sortKey === key && (sortDirection === "asc"
        ? <ArrowUp className="h-3 w-3" />
        : <ArrowDown className="h-3 w-3" />)}
    </button>
  );

  return (
    <>
      <style jsx global>{`
        .thermal-print-root { display: none; }
        .thermal-ticket-list { display: flex; flex-direction: column; align-items: flex-start; }
        .thermal-ticket {
          box-sizing: border-box;
          min-height: 0;
          height: auto;
          flex: none;
          padding: 2mm 2.5mm 4mm;
          border-bottom: 0.35mm dashed #111;
          color: #000;
          background: #fff;
          font-family: Arial, "Nirmala UI", "Noto Sans Telugu", "Arial Unicode MS", sans-serif;
          line-height: 1.25;
          overflow-wrap: anywhere;
          word-break: normal;
          text-align: left;
        }
        .thermal-title { font-weight: 800; text-align: center; line-height: 1.2; overflow-wrap: anywhere; }
        .thermal-separator { border-top: 0.25mm solid #111; margin: 1.5mm 0; width: 100%; }
        .thermal-field { display: block; margin: 0.7mm 0; }
        .thermal-label { font-weight: 700; margin-right: 1mm; }
        .thermal-value { font-weight: 400; }
        .thermal-competition, .thermal-participant { display: block; font-weight: 700; line-height: 1.2; }
        .thermal-token-label { text-align: center; font-weight: 700; margin-top: 1.5mm; }
        .thermal-token-number {
          display: block;
          text-align: center;
          white-space: nowrap;
          max-width: 100%;
          overflow: hidden;
          font-weight: 900;
          line-height: 1.05;
          margin: 1mm 0;
          letter-spacing: 0.2mm;
        }
        .thermal-organizer { text-align: center; font-size: 0.9em; line-height: 1.2; }
        .thermal-preview-stack { display: flex; flex-direction: column; align-items: center; gap: 8px; }
        .thermal-preview-paper { box-shadow: 0 1px 5px rgba(0,0,0,.15); }
        @page { size: ${settings.paperWidth}mm auto; margin: 0; }
        @media print {
          html, body { width: ${settings.paperWidth}mm !important; min-width: 0 !important; height: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; background: #fff !important; }
          body * { visibility: hidden !important; }
          .thermal-print-root, .thermal-print-root * { visibility: visible !important; }
          .thermal-print-root {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: ${settings.paperWidth}mm !important;
            margin: 0 !important;
            padding: 0 !important;
            color: #000 !important;
            background: #fff !important;
          }
          .thermal-ticket-list { display: block !important; }
          .thermal-ticket {
            display: block !important;
            width: ${settings.paperWidth}mm !important;
            min-height: 0 !important;
            height: auto !important;
            margin: 0 !important;
            padding: 2mm 2.5mm ${settings.ticketSpacing + 2}mm !important;
            border: 0 !important;
            border-bottom: 0.35mm dashed #000 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            color: #000 !important;
            background: #fff !important;
            page-break-after: always !important;
            break-after: page !important;
            overflow: visible !important;
            font-size: ${settings.textSize}pt !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .thermal-ticket:last-child { page-break-after: auto !important; break-after: auto !important; }
          .thermal-title { font-size: 1em !important; font-weight: 800 !important; }
          .thermal-separator { border-top: 0.25mm solid #000 !important; }
          .thermal-label { font-weight: 700 !important; }
          .thermal-competition, .thermal-participant { font-weight: 700 !important; }
          .thermal-token-label { font-size: 0.85em !important; }
          .thermal-token-number { overflow: visible !important; }
          .thermal-organizer { font-size: 0.85em !important; }
        }
      `}</style>

      <div className="thermal-print-screen mx-auto max-w-7xl space-y-5 pb-12">
        <header className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-1 text-xs font-semibold text-[#426C5B]">Token Management</p>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-primary">
              <Ticket className="h-6 w-6 text-[#426C5B]" />
              Thermal Token Printing
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Each participant receives a separate thermal slip using their existing assigned token.
            </p>
          </div>
        </header>

        {loadError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {loadError}
          </div>
        )}

        <section className="rounded-xl border border-border bg-white p-4 shadow-xs md:p-5">
          <div className="mb-4 flex items-center gap-2 text-sm font-bold text-ink-primary">
            <SlidersHorizontal className="h-4 w-4 text-[#426C5B]" />
            Filter assigned participant tokens
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="space-y-1 text-xs font-medium text-ink-secondary">
              Event Day
              <select className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink-primary" value={eventDay} onChange={(event) => setEventDay(event.target.value)}>
                <option value="ALL">All Days</option>
                <option value="1">Day 1</option>
                <option value="2">Day 2</option>
                <option value="3">Day 3</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-secondary">
              Competition
              <select className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink-primary" value={competitionId} onChange={(event) => setCompetitionId(event.target.value)}>
                <option value="ALL">All Competitions</option>
                {(data?.options.competitions || []).map((competition) => (
                  <option key={competition.id} value={competition.id}>
                    {competition.nameEnglish}{competition.nameTelugu ? ` / ${competition.nameTelugu}` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-secondary">
              Category
              <select className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink-primary" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                <option value="ALL">All Categories</option>
                {(data?.options.categories || []).map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-secondary">
              Participant Name
              <span className="relative block">
                <Search className="absolute left-3 top-3 h-4 w-4 text-ink-muted" />
                <Input className="pl-9" value={participantQuery} onChange={(event) => setParticipantQuery(event.target.value)} placeholder="Search name..." />
              </span>
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-secondary">
              Token Number
              <Input value={tokenQuery} onChange={(event) => setTokenQuery(event.target.value)} placeholder="Exact or partial token..." />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-semibold text-ink-primary">
              {loading ? "Loading assigned tokens…" : `${filteredRecords.length.toLocaleString()} matching participant slip${filteredRecords.length === 1 ? "" : "s"}`}
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
              <X className="mr-1 h-3.5 w-3.5" /> Clear filters
            </Button>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
            <div className="text-sm text-ink-secondary">
              <strong className="text-ink-primary">{selectedIds.size}</strong> selected slips
              <span className="px-2">·</span>
              <button type="button" className="font-semibold text-[#426C5B] hover:underline" onClick={selectAllFiltered}>Select all filtered</button>
              <span className="px-2">·</span>
              <button type="button" className="font-semibold text-[#426C5B] hover:underline" onClick={() => setSelectedIds(new Set())}>Clear selection</button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" disabled={!filteredRecords.length} onClick={() => setPreviewRecords(uniqueRecords(selectedRecords.length ? selectedRecords : filteredRecords))}>
                Preview Tokens
              </Button>
              <Button type="button" variant="soft" size="sm" disabled={!selectedRecords.length} onClick={() => requestPrint(selectedRecords)}>
                <Printer className="mr-1.5 h-3.5 w-3.5" /> Print Selected
              </Button>
              <Button type="button" size="sm" disabled={!filteredRecords.length} onClick={() => requestPrint(filteredRecords)}>
                <Printer className="mr-1.5 h-3.5 w-3.5" /> Print All Filtered
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-xs">
              <thead className="bg-[#F7F9F7] text-ink-secondary">
                <tr>
                  <th className="w-10 px-3 py-3">
                    <input
                      aria-label="Select all filtered participant slips"
                      type="checkbox"
                      checked={filteredRecords.length > 0 && filteredRecords.every((record) => selectedIds.has(record.recordId))}
                      onChange={(event) => event.target.checked ? selectAllFiltered() : deselectAllFiltered()}
                    />
                  </th>
                  <th className="px-3 py-3">{renderSortHeader("Token Number", "tokenNumber")}</th>
                  <th className="px-3 py-3">{renderSortHeader("Participant Name", "participantName")}</th>
                  <th className="px-3 py-3">Student ID</th>
                  <th className="px-3 py-3">{renderSortHeader("Registration ID", "registrationCode")}</th>
                  <th className="px-3 py-3">{renderSortHeader("Competition", "competitionNameEnglish")}</th>
                  <th className="px-3 py-3">{renderSortHeader("Category", "categoryName")}</th>
                  <th className="px-3 py-3">{renderSortHeader("Day", "eventDay")}</th>
                  <th className="px-3 py-3">{renderSortHeader("Venue", "venueName")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  <tr><td colSpan={9} className="px-4 py-12 text-center text-ink-secondary">Loading assigned token records…</td></tr>
                ) : loadError ? (
                  <tr><td colSpan={9} className="px-4 py-12 text-center text-red-700">{loadError}</td></tr>
                ) : filteredRecords.length === 0 ? (
                  <tr><td colSpan={9} className="px-4 py-12 text-center text-ink-secondary">No assigned participant tokens match these filters. Try changing or clearing the filters.</td></tr>
                ) : pageRecords.map((record) => (
                  <tr key={record.recordId} className="hover:bg-[#FAFBFA]">
                    <td className="px-3 py-3"><input aria-label={`Select ${record.participantName} ${record.tokenNumber}`} type="checkbox" checked={selectedIds.has(record.recordId)} onChange={() => toggleSelection(record.recordId)} /></td>
                    <td className="px-3 py-3 font-mono font-bold text-[#315B49]">{record.tokenNumber}</td>
                    <td className="px-3 py-3 font-medium text-ink-primary">{record.participantName}</td>
                    <td className="px-3 py-3 font-mono">{record.studentIds || "—"}</td>
                    <td className="px-3 py-3 font-mono">{record.registrationCode}</td>
                    <td className="px-3 py-3"><span className="font-medium">{record.competitionNameEnglish}</span><span className="block text-[10px] text-ink-secondary">{record.competitionNameTelugu}</span></td>
                    <td className="px-3 py-3">{record.categoryName}</td>
                    <td className="px-3 py-3">Day {record.eventDay}</td>
                    <td className="px-3 py-3">{record.venueName || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-ink-secondary">
            <span>Showing {filteredRecords.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0}–{Math.min(currentPage * PAGE_SIZE, filteredRecords.length)} of {filteredRecords.length}</span>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage((page) => page - 1)}>Previous</Button>
              <span>Page {currentPage} of {totalPages}</span>
              <Button type="button" variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((page) => page + 1)}>Next</Button>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-white p-4 shadow-xs">
          <h2 className="mb-3 text-sm font-bold text-ink-primary">Thermal printer settings</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs font-medium text-ink-secondary">Paper width
              <select disabled={!canConfigureSettings} className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink-primary disabled:opacity-60" value={settings.paperWidth} onChange={(event) => setSettings((current) => ({ ...current, paperWidth: Number(event.target.value) as PaperWidth }))}>
                <option value={80}>80mm</option>
                <option value={58}>58mm</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-secondary">Text size (pt)
              <Input disabled={!canConfigureSettings} type="number" min={7} max={14} value={settings.textSize} onChange={(event) => updateNumericSetting("textSize", event.target.value, 7, 14)} />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-secondary">Token number size (pt)
              <Input disabled={!canConfigureSettings} type="number" min={16} max={60} value={settings.tokenNumberSize} onChange={(event) => updateNumericSetting("tokenNumberSize", event.target.value, 16, 60)} />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-secondary">Slip spacing (mm)
              <Input disabled={!canConfigureSettings} type="number" min={0} max={8} value={settings.ticketSpacing} onChange={(event) => updateNumericSetting("ticketSpacing", event.target.value, 0, 8)} />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-secondary">Competition language
              <select disabled={!canConfigureSettings} className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink-primary disabled:opacity-60" value={settings.competitionLanguage} onChange={(event) => setSettings((current) => ({ ...current, competitionLanguage: event.target.value as CompetitionLanguage }))}>
                <option value="both">English and Telugu</option>
                <option value="english">English</option>
                <option value="telugu">Telugu</option>
              </select>
            </label>
            <label className="flex items-center gap-2 pt-5 text-xs font-medium text-ink-secondary">
              <input type="checkbox" disabled={!canConfigureSettings} checked={settings.showVenue} onChange={(event) => setSettings((current) => ({ ...current, showVenue: event.target.checked }))} />
              Display venue when available
            </label>
            <label className="flex items-center gap-2 pt-5 text-xs font-medium text-ink-secondary">
              <input type="checkbox" disabled={!canConfigureSettings} checked={settings.showOrganizer} onChange={(event) => setSettings((current) => ({ ...current, showOrganizer: event.target.checked }))} />
              Display organizer footer
            </label>
          </div>
          <p className="mt-3 text-[11px] text-ink-secondary">
            {canConfigureSettings ? "Settings save automatically for the organizing team." : "Only administrators can change shared print settings."}
            {" "}Telugu rendering uses installed browser/OS fonts (Nirmala UI or Noto Sans Telugu recommended).
          </p>
          {settingsError && <p role="alert" className="mt-2 text-xs text-amber-800">{settingsError}</p>}
        </section>

        <section className="rounded-xl border border-border bg-white p-4 shadow-xs">
          <div className="mb-3">
            <h2 className="text-sm font-bold text-ink-primary">Individual thermal preview</h2>
            <p className="text-xs text-ink-secondary">
              Preview uses the selected roll width and one separate ticket per participant.
            </p>
          </div>
          {previewRecords === null || effectivePreviewRecords.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-5 text-center text-sm text-ink-secondary">
              Choose Preview Tokens to view the selected slips (or all filtered slips when none are selected).
            </p>
          ) : (
            <>
              <div className="thermal-preview-stack max-h-[600px] overflow-auto rounded-lg bg-[#F0F1EF] p-3">
                {effectivePreviewRecords.map((record) => (
                  <div
                    className="thermal-preview-paper bg-white"
                    key={record.recordId}
                    style={{ width: `${settings.paperWidth}mm`, maxWidth: "100%" }}
                  >
                    <ThermalTicket record={record} settings={settings} />
                  </div>
                ))}
              </div>
              {previewRecords.length > effectivePreviewRecords.length && (
                <p className="mt-2 text-xs text-ink-secondary">
                  Showing the first {effectivePreviewRecords.length} individual slips of {previewRecords.length}. Print confirmation shows the complete job count.
                </p>
              )}
            </>
          )}
        </section>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
          Browser printing opens the standard print dialog. Select the matching 58mm/80mm roll form in the printer driver, set scale to 100%, disable browser headers/footers, and enable the printer cutter if available. Silent printing and direct ESC/POS control require a local printer bridge or dedicated software; this feature does not claim to provide either.
        </div>
      </div>

      {printBatch && (
        <div className="thermal-print-root" aria-hidden="true">
          <ThermalTickets records={printBatch} settings={settings} />
        </div>
      )}

      {(confirmationRecords || batchComplete || jobComplete) && (
        <div className="thermal-print-screen fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="thermal-print-confirmation-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
          >
            {confirmationRecords && (
              <>
                <h2 id="thermal-print-confirmation-title" className="text-lg font-bold text-ink-primary">Confirm thermal print job</h2>
                <p className="mt-1 text-sm text-ink-secondary">Review the individual slips and settings before opening your browser’s printer dialog.</p>
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-[#F7F9F7] p-3 text-center">
                  <div><strong className="block text-xl text-ink-primary">{confirmationRecordsUnique.length}</strong><span className="text-xs text-ink-secondary">Participant slips</span></div>
                  <div><strong className="block text-xl text-ink-primary">{getTokenCount(confirmationRecordsUnique)}</strong><span className="text-xs text-ink-secondary">Assigned token records</span></div>
                  <div><strong className="block text-xl text-ink-primary">{settings.paperWidth}mm</strong><span className="text-xs text-ink-secondary">Paper width</span></div>
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs text-ink-secondary">
                  <CheckCircle2 className="h-4 w-4 text-[#426C5B]" />
                  {confirmationRecordsUnique.length} distinct participant record(s); each record will print once.
                </div>
                <div className="thermal-preview-stack mt-4 max-h-64 overflow-auto rounded-lg bg-[#F0F1EF] p-3">
                  {confirmationRecordsUnique.slice(0, 3).map((record) => (
                    <div className="thermal-preview-paper bg-white" key={record.recordId} style={{ width: `${settings.paperWidth}mm`, maxWidth: "100%" }}>
                      <ThermalTicket record={record} settings={settings} />
                    </div>
                  ))}
                </div>
                {confirmationRecordsUnique.length > 3 && (
                  <p className="mt-2 text-xs text-ink-secondary">Showing 3 sample slips. The full job contains {confirmationRecordsUnique.length} slips.</p>
                )}
                <p className="mt-3 text-xs text-ink-secondary">
                  Large print jobs are sent in batches of {PRINT_BATCH_SIZE}. Confirm each browser print dialog before continuing to the next batch.
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setConfirmationRecords(null)}>Cancel</Button>
                  {printJobError && <p role="alert" className="text-sm text-red-700">{printJobError}</p>}
                  <Button type="button" onClick={() => void confirmPrint()} disabled={recordingPrintJob}>
                    <Printer className="mr-1.5 h-4 w-4" /> {recordingPrintJob ? "Recording print request…" : "Confirm and print"}
                  </Button>
                </div>
              </>
            )}

            {batchComplete && (
              <>
                <h2 id="thermal-print-confirmation-title" className="text-lg font-bold text-ink-primary">
                  {remainingBatch.length ? "Batch print dialog closed" : "Final print batch complete"}
                </h2>
                <p className="mt-2 text-sm text-ink-secondary">
                  The browser does not report whether a printer physically completed the job. Check the output before continuing.
                </p>
                <p className="mt-3 rounded-lg bg-[#F7F9F7] p-3 text-sm text-ink-primary">
                  Batch {currentBatchNumber} of {batchCount} · {printBatch?.length || 0} participant slips · {settings.paperWidth}mm
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={endPrintJob}>End job</Button>
                  <Button type="button" onClick={continuePrintJob}>
                    {remainingBatch.length ? "Continue to next batch" : "Finish"}
                  </Button>
                </div>
              </>
            )}

            {jobComplete && (
              <>
                <h2 id="thermal-print-confirmation-title" className="text-lg font-bold text-ink-primary">Print job finished</h2>
                <p className="mt-2 text-sm text-ink-secondary">
                  All {printJobRecords.length} individual participant slips were submitted to the browser print dialog across {batchCount} batch(es).
                </p>
                <div className="mt-5 flex justify-end">
                  <Button type="button" onClick={endPrintJob}>Close</Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
