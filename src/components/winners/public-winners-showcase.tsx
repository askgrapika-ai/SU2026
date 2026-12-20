"use client";

import React, { useMemo, useState } from "react";
import {
  Trophy,
  Award,
  Medal,
  Sparkles,
  School,
  Calendar,
  MapPin,
  Phone,
  ExternalLink,
  Printer,
} from "lucide-react";
import {
  WINNER_RANK_ORDER,
  getWinnerSectionInfo,
} from "@/lib/winners/grouping";

export interface PublicWinnerItem {
  id: string;
  competition_code: string;
  competition_name_english: string;
  competition_name_telugu: string;
  event_day: number;
  category_name: string;
  class_name: string | null;
  prize_rank: string;
  prize_title_english: string;
  prize_title_telugu: string;
  student_name: string;
  institution_name: string;
  remarks?: string | null;
}

interface PublicWinnersShowcaseProps {
  winners: PublicWinnerItem[];
}

function getPrizeBadge(rank: string, titleEn: string, titleTe: string) {
  switch (rank) {
    case "1ST_PRIZE":
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-950 border border-amber-400 shadow-2xs">
          <Trophy className="w-3.5 h-3.5 text-amber-600 fill-amber-500 shrink-0" />
          <span>1st Prize • {titleTe || "ప్రథమ"}</span>
        </span>
      );
    case "2ND_PRIZE":
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-slate-100 text-slate-900 border border-slate-300 shadow-2xs">
          <Medal className="w-3.5 h-3.5 text-slate-600 shrink-0" />
          <span>2nd Prize • {titleTe || "ద్వితీయ"}</span>
        </span>
      );
    case "3RD_PRIZE":
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-orange-100 text-orange-950 border border-orange-300 shadow-2xs">
          <Award className="w-3.5 h-3.5 text-orange-700 shrink-0" />
          <span>3rd Prize • {titleTe || "తృతీయ"}</span>
        </span>
      );
    case "4TH_PRIZE":
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-900 border border-indigo-200">
          <Award className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          <span>4th Prize</span>
        </span>
      );
    case "SPECIAL_ENCOURAGEMENT":
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-900 border border-purple-200">
          <Sparkles className="w-3.5 h-3.5 text-purple-600 shrink-0" />
          <span>Special Encouragement</span>
        </span>
      );
    case "SPECIAL_APPRECIATION":
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-fuchsia-50 text-fuchsia-900 border border-fuchsia-300">
          <Sparkles className="w-3.5 h-3.5 text-fuchsia-600 shrink-0" />
          <span>Special Appreciation</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-900 border border-emerald-200">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>{titleEn || "Consolation Prize"}</span>
        </span>
      );
  }
}

export function PublicWinnersShowcase({ winners }: PublicWinnersShowcaseProps) {
  const [selectedCompetition, setSelectedCompetition] = useState("ALL");

  const groupedByCompetition = useMemo(() => {
    const map = new Map<
      string,
      {
        competitionCode: string;
        nameEnglish: string;
        nameTelugu: string;
        eventDay: number;
        sections: Map<
          string,
          {
            sectionLabel: string;
            sectionOrder: number;
            showSectionHeader: boolean;
            items: Array<{ item: PublicWinnerItem; displayClassOrType: string }>;
          }
        >;
      }
    >();

    for (const w of winners) {
      let compGrp = map.get(w.competition_name_english);
      if (!compGrp) {
        compGrp = {
          competitionCode: w.competition_code || "",
          nameEnglish: w.competition_name_english,
          nameTelugu: w.competition_name_telugu,
          eventDay: w.event_day,
          sections: new Map(),
        };
        map.set(w.competition_name_english, compGrp);
      }
      const secInfo = getWinnerSectionInfo(w);
      let secBucket = compGrp.sections.get(secInfo.sectionKey);
      if (!secBucket) {
        secBucket = {
          sectionLabel: secInfo.sectionLabel,
          sectionOrder: secInfo.sectionOrder,
          showSectionHeader: secInfo.showSectionHeader,
          items: [],
        };
        compGrp.sections.set(secInfo.sectionKey, secBucket);
      }
      secBucket.items.push({ item: w, displayClassOrType: secInfo.displayClassOrType });
    }

    const result = Array.from(map.values()).map((c) => {
      const sectionEntries = Array.from(c.sections.entries())
        .sort(([, a], [, b]) => a.sectionOrder - b.sectionOrder)
        .map(([sectionKey, bucket]) => ({
          sectionKey,
          sectionLabel: bucket.sectionLabel,
          showSectionHeader: bucket.showSectionHeader,
          items: [...bucket.items].sort((x, y) => {
            const rankDiff =
              (WINNER_RANK_ORDER[x.item.prize_rank] || 99) -
              (WINNER_RANK_ORDER[y.item.prize_rank] || 99);
            if (rankDiff !== 0) return rankDiff;
            return x.item.id.localeCompare(y.item.id, undefined, { numeric: true });
          }),
        }));
      return {
        competitionCode: c.competitionCode,
        nameEnglish: c.nameEnglish,
        nameTelugu: c.nameTelugu,
        eventDay: c.eventDay,
        total: sectionEntries.reduce((acc, s) => acc + s.items.length, 0),
        sections: sectionEntries,
      };
    });

    result.sort((a, b) =>
      a.competitionCode.localeCompare(b.competitionCode, undefined, { numeric: true })
    );
    return result;
  }, [winners]);

  const schoolCount = useMemo(() => {
    return new Set(winners.map((w) => w.institution_name)).size;
  }, [winners]);

  const statsSummary = useMemo(
    () => ({
      total: winners.length,
      first: winners.filter((w) => w.prize_rank === "1ST_PRIZE").length,
      schools: schoolCount,
      competitions: groupedByCompetition.length,
    }),
    [winners, schoolCount, groupedByCompetition.length]
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2B1810] flex flex-col font-sans">
      {/* Top Akondi Trust Navigation Bar */}
      <nav className="bg-white border-b border-[#EADBC8] sticky top-0 z-30 shadow-xs no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#800000] to-[#B91C1C] text-amber-200 flex items-center justify-center shadow-sm">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-[#C2410C]">
                Akondi Simhachalam Services Trust
              </div>
              <div className="text-sm sm:text-base font-black text-[#6B0F0F]">
                Bharatiya Samskruti Utsav 2026
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="https://akonditrust.com/samskrutiutsav"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl text-xs font-bold border border-[#EADBC8] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-[#6B0F0F] inline-flex items-center gap-1.5 transition-colors"
            >
              <span>akonditrust.com</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#800000] hover:bg-[#660000] text-amber-100 inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              title="Print all competition winners"
            >
              <Printer className="h-3.5 w-3.5 text-amber-300" />
              <span>Print All Results</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section (Akondi Trust Maroon + Saffron + Gold Aesthetics) */}
      <header className="bg-gradient-to-r from-[#6E0D0D] via-[#8B1A1A] to-[#B45309] text-white border-b-4 border-amber-400">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-extrabold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" />
                <span>SU2026 Official Final Winners Portal</span>
              </div>
              <p className="font-telugu text-lg sm:text-xl font-bold text-amber-200">
                భారతీయ సంస్కృతి మన వారసత్వం • భారతీయ సంస్కృతి ఉత్సవ్ - 2026 విజేతలు
              </p>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                Cultural Competitions: Final Winners List
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-amber-100/90 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-amber-300" />
                  <span>
                    Award Ceremony: <strong className="text-white">21 December 2026, 04:30 PM</strong>
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-amber-300" />
                  <span>Open Dias, Amalapuram</span>
                </span>
              </div>
            </div>

            {/* Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
              <div className="bg-black/25 backdrop-blur-xs border border-amber-300/25 rounded-xl px-3.5 py-2.5 text-center">
                <div className="text-xl sm:text-2xl font-black text-amber-300">{statsSummary.total}</div>
                <div className="text-[11px] font-semibold text-amber-100/80">Total Winners</div>
              </div>
              <div className="bg-black/25 backdrop-blur-xs border border-amber-300/25 rounded-xl px-3.5 py-2.5 text-center">
                <div className="text-xl sm:text-2xl font-black text-amber-300">{statsSummary.first}</div>
                <div className="text-[11px] font-semibold text-amber-100/80">1st Prizes</div>
              </div>
              <div className="bg-black/25 backdrop-blur-xs border border-amber-300/25 rounded-xl px-3.5 py-2.5 text-center">
                <div className="text-xl sm:text-2xl font-black text-amber-300">{statsSummary.competitions}</div>
                <div className="text-[11px] font-semibold text-amber-100/80">Competitions</div>
              </div>
              <div className="bg-black/25 backdrop-blur-xs border border-amber-300/25 rounded-xl px-3.5 py-2.5 text-center">
                <div className="text-xl sm:text-2xl font-black text-amber-300">{statsSummary.schools}</div>
                <div className="text-[11px] font-semibold text-amber-100/80">Schools / Colleges</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Direct Competition Chips */}
        <section className="bg-white rounded-2xl border border-[#EADBC8] p-4 shadow-xs space-y-3 no-print">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#800000]">
            Select Competition
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCompetition("ALL")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                selectedCompetition === "ALL"
                  ? "bg-[#800000] text-amber-100 shadow-xs"
                  : "bg-[#FAF7F2] text-[#5C3A21] hover:bg-[#F3ECE1] border border-[#EADBC8]"
              }`}
            >
              All Competitions ({winners.length})
            </button>
            {groupedByCompetition.map((c) => {
              const isActive = selectedCompetition === c.nameEnglish;
              return (
                <button
                  key={c.nameEnglish}
                  type="button"
                  onClick={() => setSelectedCompetition(c.nameEnglish)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#800000] text-amber-100 shadow-xs"
                      : "bg-[#FAF7F2] text-[#5C3A21] hover:bg-[#F3ECE1] border border-[#EADBC8]"
                  }`}
                >
                  {c.nameEnglish} ({c.total})
                </button>
              );
            })}
          </div>
        </section>

        {/* Results Grouped by Competition & Category (All competitions always included when printing) */}
        <div className="space-y-6">
          {groupedByCompetition.map((compGroup) => {
            const isVisibleOnScreen =
              selectedCompetition === "ALL" || selectedCompetition === compGroup.nameEnglish;

            return (
              <section
                key={compGroup.nameEnglish}
                className={`${
                  isVisibleOnScreen ? "block" : "hidden print:block"
                } bg-white rounded-2xl border border-[#EADBC8] shadow-xs overflow-hidden print:break-inside-avoid-page`}
              >
                {/* Competition Header */}
                <div className="bg-gradient-to-r from-[#FFF7EC] to-[#FFFDF9] border-b border-[#EADBC8] px-5 py-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg sm:text-xl font-black text-[#6B0F0F] flex flex-wrap items-baseline gap-2">
                      <span>{compGroup.nameEnglish}</span>
                      <span className="font-telugu text-base font-bold text-[#C2410C]">
                        ({compGroup.nameTelugu})
                      </span>
                    </h2>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#800000]/10 text-[#800000] border border-[#800000]/20">
                    {compGroup.total} {compGroup.total === 1 ? "Winner" : "Winners"}
                  </span>
                </div>

                {/* Subsections (Category / Groups-Solos / Flat Prize Order) */}
                <div className="divide-y divide-[#F2E7D8]">
                  {compGroup.sections.map((sec) => (
                    <div key={sec.sectionKey} className="p-4 sm:p-5 space-y-3">
                      {sec.showSectionHeader && (
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#9A3412] bg-amber-50 border border-amber-200 px-3 py-1 rounded-lg">
                            {sec.sectionLabel}
                          </h3>
                          <span className="text-xs font-semibold text-[#7D6352]">
                            {sec.items.length} {sec.items.length === 1 ? "Prize" : "Prizes"}
                          </span>
                        </div>
                      )}

                      {/* Mobile Card View */}
                      <div className="grid grid-cols-1 gap-2.5 md:hidden print:hidden">
                        {sec.items.map(({ item: w, displayClassOrType }) => (
                          <div
                            key={w.id}
                            className="rounded-xl border border-[#EFE3D3] bg-[#FFFDF9] p-3.5 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              {getPrizeBadge(w.prize_rank, w.prize_title_english, w.prize_title_telugu)}
                              {displayClassOrType && (
                                <span className="text-xs font-bold text-[#7D6352] bg-[#FAF7F2] px-2 py-0.5 rounded-md border border-[#EADBC8]">
                                  {displayClassOrType}
                                </span>
                              )}
                            </div>
                            <div className="font-bold text-sm text-[#2B1810]">
                              {w.student_name}
                            </div>
                            <div className="text-xs font-medium text-[#6B4F3B] flex items-center gap-1.5">
                              <School className="w-3.5 h-3.5 text-[#C2410C] shrink-0" />
                              <span>{w.institution_name}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop & Print Clean Table */}
                      <div className="hidden md:block print:block">
                        <table className="w-full table-fixed text-left border-collapse text-sm">
                          <thead>
                            <tr className="bg-[#FAF7F2] text-[11px] font-extrabold uppercase tracking-wider text-[#6B4F3B] border-b border-[#EADBC8]">
                              <th className="py-2.5 px-3 w-[24%]">Prize</th>
                              <th className="py-2.5 px-3 w-[34%]">Participant Name</th>
                              <th className="py-2.5 px-3 w-[12%]">Class</th>
                              <th className="py-2.5 px-3 w-[30%]">School / College</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F5EDE1]">
                            {sec.items.map(({ item: w, displayClassOrType }) => (
                              <tr key={w.id} className="hover:bg-[#FFF9F0] transition-colors">
                                <td className="py-2.5 px-3 align-middle">
                                  {getPrizeBadge(w.prize_rank, w.prize_title_english, w.prize_title_telugu)}
                                </td>
                                <td className="py-2.5 px-3 align-middle font-bold text-[#2B1810] break-words">
                                  {w.student_name}
                                </td>
                                <td className="py-2.5 px-3 align-middle text-xs font-bold text-[#6B4F3B]">
                                  {displayClassOrType || "—"}
                                </td>
                                <td className="py-2.5 px-3 align-middle text-xs font-semibold text-[#573D2C] break-words">
                                  {w.institution_name}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </main>

      {/* Akondi Trust Footer */}
      <footer className="bg-[#3B0A0A] text-amber-100/85 border-t-4 border-amber-500 mt-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="text-center sm:text-left space-y-1">
            <div className="font-black text-amber-300 text-sm">
              Akondi Simhachalam Services Trust • అమలాపురం
            </div>
            <div>Hanuman Mandir, Yerramilli Street, Amalapuram • Bharatiya Samskruti Utsav 2026</div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-amber-300" />
              <span>98854 50524</span>
            </span>
            <a
              href="https://akonditrust.com/samskrutiutsav"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-200 hover:text-white underline inline-flex items-center gap-1"
            >
              <span>akonditrust.com/samskrutiutsav</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
