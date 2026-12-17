"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  BarChart3,
  Search,
  Ticket,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  assignTokenAction,
  autoAssignTokenAction,
  generateTokensAction,
  getTokenManagementDataAction,
  reassignTokenAction,
  releaseTokenAction,
  updateTokenSettingsAction,
  voidTokenAction,
} from "@/lib/tokens/management-actions";
import { TokenManagementData } from "@/types/token-management";

export type TokenManagementSection =
  | "dashboard"
  | "generation"
  | "assignment"
  | "inventory"
  | "search"
  | "corrections"
  | "reports"
  | "settings";

const SECTIONS: Array<{ key: TokenManagementSection | "print"; label: string; href: string }> = [
  { key: "dashboard", label: "Dashboard", href: "/tokens" },
  { key: "generation", label: "Generate", href: "/tokens/generation" },
  { key: "assignment", label: "Assign", href: "/tokens/assignment" },
  { key: "print", label: "Thermal Print", href: "/tokens/print" },
  { key: "inventory", label: "Inventory", href: "/tokens/inventory" },
  { key: "search", label: "Search", href: "/tokens/search" },
  { key: "corrections", label: "Corrections", href: "/tokens/corrections" },
  { key: "reports", label: "Reports", href: "/tokens/reports" },
  { key: "settings", label: "Settings", href: "/tokens/settings" },
];

const STATUS_STYLES: Record<string, string> = {
  AVAILABLE: "bg-emerald-50 text-emerald-800",
  ASSIGNED: "bg-blue-50 text-blue-800",
  VOID: "bg-slate-100 text-slate-600",
};

function downloadCsv(filename: string, rows: string[][]) {
  const contents = rows
    .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  const blob = new Blob(["\uFEFF", contents], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function TokenManagementWorkspace({
  section,
  allowedSections,
  canPrint,
}: {
  section: TokenManagementSection;
  allowedSections: TokenManagementSection[];
  canPrint: boolean;
}) {
  const [data, setData] = useState<TokenManagementData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [dayFilter, setDayFilter] = useState("ALL");
  const [competitionFilter, setCompetitionFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedTokenId, setSelectedTokenId] = useState("");
  const [replacementTokenId, setReplacementTokenId] = useState("");
  const [registrationCode, setRegistrationCode] = useState("");
  const [reason, setReason] = useState("");
  const [correction, setCorrection] = useState<"release" | "reassign" | "void">("release");
  const [competitionCode, setCompetitionCode] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [venueName, setVenueName] = useState("");
  const [tokenCount, setTokenCount] = useState(1);
  const [generationConfirmation, setGenerationConfirmation] = useState(false);
  const [page, setPage] = useState(1);

  const reload = async () => {
    setLoading(true);
    setError("");
    const result = await getTokenManagementDataAction();
    if (result.success) {
      setData(result.data);
      setCompetitionCode((current) => current || result.data.competitions[0]?.code || "");
      setCategoryName((current) => current || result.data.categories[0]?.name || "");
      setVenueName((current) => current || result.data.venues[0]?.name || "");
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  useEffect(() => {
    void reload();
  }, []);

  const selectedCompetition = data?.competitions.find((item) => item.code === competitionCode);
  const filteredTokens = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return (data?.tokens || []).filter((token) => {
      const participantText = token.participants
        .map((participant) => `${participant.participantName} ${participant.studentId} ${participant.studentCode}`)
        .join(" ")
        .toLocaleLowerCase();
      const competitionText = `${token.competitionCode} ${token.competitionNameEnglish} ${token.competitionNameTelugu}`.toLocaleLowerCase();
      return (
        (dayFilter === "ALL" || token.eventDay === Number(dayFilter)) &&
        (competitionFilter === "ALL" || token.competitionCode === competitionFilter) &&
        (categoryFilter === "ALL" || token.categoryName === categoryFilter) &&
        (statusFilter === "ALL" || token.status === statusFilter) &&
        (!needle ||
          token.tokenNumber.toLocaleLowerCase().includes(needle) ||
          (token.registrationCode || "").toLocaleLowerCase().includes(needle) ||
          participantText.includes(needle) ||
          competitionText.includes(needle))
      );
    });
  }, [categoryFilter, competitionFilter, data, dayFilter, query, statusFilter]);
  const pageSize = 25;
  const pages = Math.max(1, Math.ceil(filteredTokens.length / pageSize));
  const pageTokens = filteredTokens.slice((page - 1) * pageSize, page * pageSize);
  const selectedToken = data?.tokens.find((token) => token.tokenId === selectedTokenId);
  const availableRegistrations = (data?.registrations || []).filter(
    (registration) =>
      registration.status === "CONFIRMED" &&
      !registration.tokenNumber &&
      (!competitionFilter || competitionFilter === "ALL" || registration.competitionCode === competitionFilter)
  );
  const eligibleRegistrations = (data?.registrations || []).filter(
    (registration) =>
      registration.status === "CONFIRMED" &&
      registration.competitionCode === competitionCode &&
      registration.categoryName === categoryName &&
      registration.eventDay === selectedCompetition?.eventDay
  );
  const generatedCount = (data?.tokens || []).filter(
    (token) => token.competitionCode === competitionCode && token.categoryName === categoryName
  ).length;
  const assignedCount = (data?.tokens || []).filter(
    (token) =>
      token.competitionCode === competitionCode &&
      token.categoryName === categoryName &&
      token.status === "ASSIGNED"
  ).length;
  const availableCount = (data?.tokens || []).filter(
    (token) =>
      token.competitionCode === competitionCode &&
      token.categoryName === categoryName &&
      token.status === "AVAILABLE"
  ).length;

  const runOperation = async (
    action: () => Promise<{ success: boolean; error?: string; message?: string }>
  ) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await action();
      if (!result.success) setError(result.error || "Token operation failed.");
      else {
        setNotice(result.message || "Token operation completed.");
        await reload();
      }
    } catch (caught) {
      console.error("Token management operation failed:", caught);
      setError("Token operation failed. See the server log for details.");
    } finally {
      setBusy(false);
    }
  };

  const handleGenerate = () => {
    setGenerationConfirmation(true);
  };

  const confirmGeneration = () => {
    setGenerationConfirmation(false);
    void runOperation(() =>
      generateTokensAction({
        competitionCode,
        categoryName,
        eventDay: selectedCompetition?.eventDay || 1,
        venueName,
        count: tokenCount,
      })
    );
  };

  const handleAssign = () => {
    if (!selectedTokenId || !registrationCode) {
      setError("Select an available token and a confirmed registration.");
      return;
    }
    const registration = data?.registrations.find(
      (item) => item.registrationCode === registrationCode
    );
    if (!registration) {
      setError("The selected registration is no longer available.");
      return;
    }
    const participants = registration.participants.map((participant) => participant.participantName).join(", ");
    if (!window.confirm(
      `Assign ${selectedToken?.tokenNumber} to ${participants} (${registration.registrationCode})?`
    )) return;
    void runOperation(() => assignTokenAction({ tokenId: selectedTokenId, registrationCode }));
  };

  const handleAutomaticAssignment = () => {
    const registration = data?.registrations.find(
      (item) => item.registrationCode === registrationCode
    );
    if (!registration) {
      setError("Select a confirmed registration first.");
      return;
    }
    if (!window.confirm(
      `Assign the next available matching token to ${registration.participants.map((person) => person.participantName).join(", ")} (${registration.registrationCode})?`
    )) return;
    void runOperation(() => autoAssignTokenAction({ registrationCode }));
  };

  const handleCorrection = () => {
    if (!selectedTokenId || !reason.trim()) {
      setError("Select a token and enter a reason for the correction.");
      return;
    }
    const action = correction === "release"
      ? () => releaseTokenAction({ tokenId: selectedTokenId, reason: reason.trim() })
      : correction === "void"
        ? () => voidTokenAction({ tokenId: selectedTokenId, reason: reason.trim() })
        : () => reassignTokenAction({
            tokenId: selectedTokenId,
            replacementTokenId,
            reason: reason.trim(),
          });
    void runOperation(action);
  };

  const exportRows = () => {
    const rows = [
      ["Token Number", "Competition", "Category", "Event Day", "Venue", "Status", "Registration ID", "Participant Name", "Generated By", "Generated At", "Assigned By", "Assigned At"],
      ...filteredTokens.map((token) => [
        token.tokenNumber,
        `${token.competitionNameEnglish} (${token.competitionCode})`,
        token.categoryName,
        `Day ${token.eventDay}`,
        token.venueName,
        token.status,
        token.registrationCode || "",
        token.participants.map((participant) => participant.participantName).join("; "),
        token.generatedBy,
        token.generatedAt,
        token.assignedBy || "",
        token.assignedAt || "",
      ]),
    ];
    return rows;
  };

  const exportCsv = () => downloadCsv(`BSU2026_Token_Report_${Date.now()}.csv`, exportRows());
  const exportXlsx = () => {
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet(exportRows());
    XLSX.utils.book_append_sheet(workbook, sheet, "Token Report");
    XLSX.writeFile(workbook, `BSU2026_Token_Report_${Date.now()}.xlsx`);
  };

  const saveSettings = () => {
    if (!data) return;
    void runOperation(() => updateTokenSettingsAction(data.settings));
  };

  const activeSection = SECTIONS.find((item) => item.key === section);
  const heading = activeSection?.label || "Token Management";

  if (loading && !data) {
    return <div className="p-12 text-center text-sm text-ink-secondary"><RefreshCw className="mx-auto mb-2 h-5 w-5 animate-spin" />Loading token records…</div>;
  }

  if (error && !data) {
    return <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 pb-12">
      <header className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-semibold text-[#426C5B]">Token Management</p>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-primary"><Ticket className="h-6 w-6 text-[#426C5B]" />{heading}</h1>
          <p className="mt-1 text-sm text-ink-secondary">Manage existing token inventory and registration assignments.</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => void reload()} disabled={loading}><RefreshCw className="mr-1.5 h-3.5 w-3.5" />Refresh</Button>
      </header>

      <nav className="flex flex-wrap gap-2 rounded-xl border border-border bg-white p-3" aria-label="Token management pages">
        {SECTIONS.filter((item) => item.key === "print" ? canPrint : allowedSections.includes(item.key)).map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className={`rounded-lg px-3 py-2 text-xs font-semibold ${item.key === section ? "bg-soft-green text-[#315B49]" : "text-ink-secondary hover:bg-[#F4F6F3]"}`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}

      {section === "dashboard" && data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Eligible registrations", data.dashboard.totalEligibleRegistrations],
              ["Tokens generated", data.dashboard.totalTokensGenerated],
              ["Tokens assigned", data.dashboard.totalTokensAssigned],
              ["Available tokens", data.dashboard.availableTokens],
              ["Registrations without tokens", data.dashboard.registrationsWithoutTokens],
              ["Voided tokens", data.dashboard.voidedTokens],
              ["Print requests", data.dashboard.printRequests],
            ].map(([label, count]) => (
              <div key={label} className="rounded-xl border border-border bg-white p-4 shadow-xs">
                <p className="text-xs text-ink-secondary">{label}</p>
                <p className="mt-1 text-2xl font-bold text-ink-primary">{Number(count).toLocaleString()}</p>
              </div>
            ))}
          </div>
          <SummaryTable title="Category-wise distribution" columns={["Category", "Eligible", "Generated", "Assigned", "Available", "Pending"]} rows={data.dashboard.byCategory.map((row) => [row.categoryName, row.eligibleRegistrations, row.tokensGenerated, row.tokensAssigned, row.tokensAvailable, row.registrationsWithoutTokens])} />
          <SummaryTable title="Competition-wise distribution" columns={["Competition", "Day", "Category", "Eligible", "Generated", "Assigned", "Available", "Pending"]} rows={data.dashboard.byCompetition.map((row) => [`${row.competitionNameEnglish} / ${row.competitionNameTelugu}`, `Day ${row.eventDay}`, row.categoryName, row.eligibleRegistrations, row.tokensGenerated, row.tokensAssigned, row.tokensAvailable, row.pendingAssignments])} />
          <SummaryTable title="Day-wise distribution" columns={["Event Day", "Generated", "Assigned", "Available", "Pending"]} rows={data.dashboard.byDay.map((row) => [`Day ${row.eventDay}`, row.generated, row.assigned, row.available, row.pending])} />
        </>
      )}

      {section === "generation" && data && (
        <section className="rounded-xl border border-border bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-ink-primary">Generate additional competition tokens</h2>
          <p className="mt-1 text-xs text-ink-secondary">Generation is operator-initiated. Existing token numbers are preserved; generated values use the competition’s established prefix.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1 text-xs text-ink-secondary">Competition
              <select className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink-primary" value={competitionCode} onChange={(event) => { setCompetitionCode(event.target.value); setCategoryName(""); }}>
                {data.competitions.map((item) => <option key={item.code} value={item.code}>{item.nameEnglish} / {item.nameTelugu}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs text-ink-secondary">Category
              <select className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink-primary" value={categoryName} onChange={(event) => setCategoryName(event.target.value)}>
                {(selectedCompetition?.eligibleCategories || data.categories).map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs text-ink-secondary">Venue (optional)
              <select className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink-primary" value={venueName} onChange={(event) => setVenueName(event.target.value)}>
                <option value="">No venue restriction</option>
                {data.venues.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs text-ink-secondary">Additional tokens
              <Input type="number" min={1} max={1000} value={tokenCount} onChange={(event) => setTokenCount(Math.max(1, Math.min(1000, Number(event.target.value) || 1)))} />
            </label>
          </div>
          <div className="mt-4 grid gap-2 rounded-lg bg-[#F7F9F7] p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <p>Event day: <strong>Day {selectedCompetition?.eventDay || "—"}</strong></p>
            <p>Existing generated: <strong>{generatedCount}</strong></p>
            <p>Assigned: <strong>{assignedCount}</strong></p>
            <p>Available: <strong>{availableCount}</strong></p>
            <p>Eligible registrations: <strong>{eligibleRegistrations.length}</strong></p>
            <p>Additional requested: <strong>{tokenCount}</strong></p>
          </div>
          <Button className="mt-4" disabled={busy || !competitionCode || !categoryName} onClick={handleGenerate}>Review generation</Button>
        </section>
      )}

      {section === "assignment" && data && (
        <section className="rounded-xl border border-border bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-ink-primary">Assign an available token</h2>
          <p className="mt-1 text-xs text-ink-secondary">Only confirmed registrations without an active token are eligible. Competition, category, event day and venue are validated by the server.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-ink-secondary">Confirmed registration
              <select className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink-primary" value={registrationCode} onChange={(event) => setRegistrationCode(event.target.value)}>
                <option value="">Select registration</option>
                {availableRegistrations.map((registration) => <option key={registration.registrationId} value={registration.registrationCode}>{registration.registrationCode} · {registration.participants.map((participant) => participant.participantName).join(", ")} · {registration.competitionNameEnglish}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs text-ink-secondary">Available token
              <select className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink-primary" value={selectedTokenId} onChange={(event) => setSelectedTokenId(event.target.value)}>
                <option value="">Select token</option>
                {data.tokens.filter((token) => token.status === "AVAILABLE").map((token) => <option key={token.tokenId} value={token.tokenId}>{token.tokenNumber} · {token.competitionCode} · {token.categoryName} · Day {token.eventDay}</option>)}
              </select>
            </label>
          </div>
          {registrationCode && data.registrations.filter((item) => item.registrationCode === registrationCode).map((registration) => (
            <div className="mt-4 rounded-lg border border-border bg-[#F8FAF9] p-4 text-sm" key={registration.registrationId}>
              <p><strong>Participant:</strong> {registration.participants.map((person) => person.participantName).join(", ")}</p>
              <p><strong>Student ID:</strong> {registration.participants.map((person) => person.studentId).filter(Boolean).join(", ") || "—"}</p>
              <p><strong>Institution:</strong> {registration.participants.map((person) => person.institutionName).filter(Boolean).join(", ") || "—"}</p>
              <p><strong>Competition:</strong> {registration.competitionNameEnglish} · <strong>Category:</strong> {registration.categoryName} · <strong>Day:</strong> {registration.eventDay}</p>
              <p><strong>Registration:</strong> {registration.registrationCode} · <strong>Token:</strong> {selectedToken?.tokenNumber || "Not selected"}</p>
            </div>
          ))}
          <Button className="mt-4" disabled={busy || !selectedTokenId || !registrationCode} onClick={handleAssign}>Confirm assignment</Button>
          <Button className="ml-2 mt-4" variant="outline" disabled={busy || !registrationCode} onClick={handleAutomaticAssignment}>Assign next matching token</Button>
        </section>
      )}

      {(section === "inventory" || section === "search" || section === "corrections" || section === "reports") && data && (
        <section className="rounded-xl border border-border bg-white shadow-xs">
          <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-2 lg:grid-cols-5">
            <label className="relative block sm:col-span-2 lg:col-span-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-ink-muted" />
              <Input className="pl-9" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Token, participant, student or registration" />
            </label>
            <select className="h-10 rounded-lg border border-border bg-white px-3 text-sm" value={dayFilter} onChange={(event) => setDayFilter(event.target.value)}><option value="ALL">All days</option><option value="1">Day 1</option><option value="2">Day 2</option><option value="3">Day 3</option></select>
            <select className="h-10 rounded-lg border border-border bg-white px-3 text-sm" value={competitionFilter} onChange={(event) => setCompetitionFilter(event.target.value)}><option value="ALL">All competitions</option>{data.competitions.map((item) => <option key={item.code} value={item.code}>{item.nameEnglish}</option>)}</select>
            <select className="h-10 rounded-lg border border-border bg-white px-3 text-sm" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="ALL">All categories</option>{data.categories.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select>
            <select className="h-10 rounded-lg border border-border bg-white px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="ALL">All statuses</option><option value="AVAILABLE">Available</option><option value="ASSIGNED">Assigned</option><option value="VOID">Void</option></select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4">
            <p className="text-sm font-semibold text-ink-primary">{filteredTokens.length} matching token records</p>
            {section === "reports" && <div className="flex gap-2"><Button variant="outline" size="sm" onClick={exportCsv}>Export CSV</Button><Button variant="outline" size="sm" onClick={exportXlsx}>Export XLSX</Button><Button variant="outline" size="sm" onClick={() => window.print()}>Print report</Button></div>}
          </div>
          {section === "corrections" && (
            <div className="grid gap-3 border-b border-border bg-[#FBFCFB] p-4 sm:grid-cols-4">
              <select className="h-10 rounded-lg border border-border bg-white px-3 text-sm" value={selectedTokenId} onChange={(event) => { setSelectedTokenId(event.target.value); setReplacementTokenId(""); }}><option value="">Select token</option>{filteredTokens.map((token) => <option key={token.tokenId} value={token.tokenId}>{token.tokenNumber} · {token.status}</option>)}</select>
              <select className="h-10 rounded-lg border border-border bg-white px-3 text-sm" value={correction} onChange={(event) => { setCorrection(event.target.value as typeof correction); setReplacementTokenId(""); }}><option value="release">Release assignment</option><option value="reassign">Replace assigned token</option><option value="void">Void damaged token</option></select>
              {correction === "reassign" && <select className="h-10 rounded-lg border border-border bg-white px-3 text-sm" value={replacementTokenId} onChange={(event) => setReplacementTokenId(event.target.value)}><option value="">Replacement available token</option>{data.tokens.filter((token) => { const current = data.tokens.find((item) => item.tokenId === selectedTokenId); return token.status === "AVAILABLE" && current && token.competitionCode === current.competitionCode && token.categoryId === current.categoryId && token.categoryName === current.categoryName && token.eventDay === current.eventDay && token.venueName === current.venueName; }).map((token) => <option key={token.tokenId} value={token.tokenId}>{token.tokenNumber} · {token.categoryName} · Day {token.eventDay}</option>)}</select>}
              <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Required correction reason" />
              <Button variant="outline" disabled={busy || !selectedTokenId || !reason.trim() || (correction === "reassign" && !replacementTokenId)} onClick={handleCorrection}>Apply correction</Button>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-xs">
              <thead className="bg-[#F7F9F7] text-ink-secondary"><tr>{["Token", "Competition", "Category", "Day", "Venue", "Status", "Registration", "Participant(s)", "Generated", "Assigned"].map((heading) => <th className="px-3 py-3" key={heading}>{heading}</th>)}</tr></thead>
              <tbody className="divide-y divide-border">
                {!pageTokens.length ? <tr><td colSpan={10} className="p-10 text-center text-ink-secondary">No token records match your filters.</td></tr> : pageTokens.map((token) => (
                  <tr className="hover:bg-[#FAFBFA]" key={token.tokenId}>
                    <td className="px-3 py-3 font-mono font-bold">{token.tokenNumber}</td>
                    <td className="px-3 py-3">{token.competitionNameEnglish}<span className="block text-[10px] text-ink-secondary">{token.competitionNameTelugu}</span></td>
                    <td className="px-3 py-3">{token.categoryName}</td>
                    <td className="px-3 py-3">Day {token.eventDay}</td>
                    <td className="px-3 py-3">{token.venueName || "—"}</td>
                    <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 font-semibold ${STATUS_STYLES[token.status] || ""}`}>{token.status}</span></td>
                    <td className="px-3 py-3 font-mono">{token.registrationCode || "—"}</td>
                    <td className="px-3 py-3">{token.participants.map((person) => person.participantName).join(", ") || "—"}</td>
                    <td className="px-3 py-3">{token.generatedBy}<span className="block text-[10px]">{new Date(token.generatedAt).toLocaleString()}</span></td>
                    <td className="px-3 py-3">{token.assignedBy || "—"}<span className="block text-[10px]">{token.assignedAt ? new Date(token.assignedAt).toLocaleString() : ""}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-ink-secondary">
            <span>Page {page} of {pages}</span>
            <div className="flex gap-2"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>Next</Button></div>
          </div>
        </section>
      )}

      {section === "settings" && data && (
        <section className="rounded-xl border border-border bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-ink-primary">Token and thermal print settings</h2>
          <p className="mt-1 text-xs text-ink-secondary">These settings are stored with token-management data and applied to thermal printing.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <SettingSelect label="Paper width" value={String(data.settings.paperWidth)} choices={[["58", "58mm"], ["80", "80mm"]]} onChange={(value) => setData({ ...data, settings: { ...data.settings, paperWidth: Number(value) as 58 | 80 }})} />
            <SettingNumber label="Text size (pt)" value={data.settings.textSize} min={7} max={14} onChange={(value) => setData({ ...data, settings: { ...data.settings, textSize: value }})} />
            <SettingNumber label="Token number size (pt)" value={data.settings.tokenNumberSize} min={16} max={60} onChange={(value) => setData({ ...data, settings: { ...data.settings, tokenNumberSize: value }})} />
            <SettingNumber label="Slip spacing (mm)" value={data.settings.ticketSpacing} min={0} max={8} onChange={(value) => setData({ ...data, settings: { ...data.settings, ticketSpacing: value }})} />
            <SettingSelect label="Competition language" value={data.settings.competitionLanguage} choices={[["both", "English and Telugu"], ["english", "English"], ["telugu", "Telugu"]]} onChange={(value) => setData({ ...data, settings: { ...data.settings, competitionLanguage: value as TokenManagementData["settings"]["competitionLanguage"] }})} />
            <label className="flex items-center gap-2 pt-5 text-xs text-ink-secondary"><input type="checkbox" checked={data.settings.showVenue} onChange={(event) => setData({ ...data, settings: { ...data.settings, showVenue: event.target.checked }})} />Show venue when available</label>
            <label className="flex items-center gap-2 pt-5 text-xs text-ink-secondary"><input type="checkbox" checked={data.settings.showOrganizer} onChange={(event) => setData({ ...data, settings: { ...data.settings, showOrganizer: event.target.checked }})} />Show organizer footer</label>
          </div>
          <Button className="mt-4" disabled={busy} onClick={saveSettings}>Save token settings</Button>
        </section>
      )}

      {section === "reports" && data && (
        <>
          <SummaryTable title="Assignment history" columns={["When", "Action", "Token", "Registration", "Operator", "Reason"]} rows={data.assignmentHistory.map((event) => [new Date(event.occurredAt).toLocaleString(), event.action, data.tokens.find((token) => token.tokenId === event.tokenId)?.tokenNumber || event.tokenId, event.registrationCode, `${event.performedByName} (${event.performedBy})`, event.reason || "—"])} />
          <SummaryTable title="Print history (requests only; physical output is not confirmed)" columns={["When", "Print type", "Token", "Operator", "Result"]} rows={data.printHistory.map((event) => [new Date(event.requestedAt).toLocaleString(), event.printType, data.tokens.find((token) => token.tokenId === event.tokenId)?.tokenNumber || event.tokenId, `${event.requestedByName} (${event.requestedBy})`, event.result])} />
        </>
      )}

      {generationConfirmation && selectedCompetition && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div role="dialog" aria-modal="true" className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl">
            <h2 className="text-lg font-bold text-ink-primary">Confirm token generation</h2>
            <p className="mt-3 text-sm">Competition: <strong>{selectedCompetition.nameEnglish} / {selectedCompetition.nameTelugu}</strong></p>
            <p className="text-sm">Category: <strong>{categoryName}</strong> · Day: <strong>{selectedCompetition.eventDay}</strong></p>
            <p className="text-sm">Existing generated: <strong>{generatedCount}</strong> · Assigned: <strong>{assignedCount}</strong> · Available: <strong>{availableCount}</strong></p>
            <p className="text-sm">Eligible registrations: <strong>{eligibleRegistrations.length}</strong> · Additional requested: <strong>{tokenCount}</strong></p>
            <p className="mt-3 text-xs text-ink-secondary">This creates additional inventory only after confirmation and will not alter existing assignments.</p>
            <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setGenerationConfirmation(false)}>Cancel</Button><Button disabled={busy} onClick={confirmGeneration}>Confirm generation</Button></div>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryTable({
  title,
  columns,
  rows,
}: {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}) {
  return (
    <section className="rounded-xl border border-border bg-white shadow-xs">
      <h2 className="flex items-center gap-2 border-b border-border p-4 text-sm font-bold text-ink-primary"><BarChart3 className="h-4 w-4 text-[#426C5B]" />{title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F7F9F7] text-ink-secondary"><tr>{columns.map((column) => <th className="px-3 py-3" key={column}>{column}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">{rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td className="px-3 py-2.5" key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

function SettingNumber({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return <label className="space-y-1 text-xs text-ink-secondary">{label}<Input type="number" min={min} max={max} value={value} onChange={(event) => onChange(Math.min(max, Math.max(min, Number(event.target.value) || min)))} /></label>;
}

function SettingSelect({
  label,
  value,
  choices,
  onChange,
}: {
  label: string;
  value: string;
  choices: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  return <label className="space-y-1 text-xs text-ink-secondary">{label}<select className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink-primary" value={value} onChange={(event) => onChange(event.target.value)}>{choices.map(([key, title]) => <option value={key} key={key}>{title}</option>)}</select></label>;
}
