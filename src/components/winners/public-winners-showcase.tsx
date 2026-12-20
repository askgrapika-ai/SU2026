"use client";

import React, { useMemo, useState } from "react";
import {
  Trophy,
  Award,
  Medal,
  Sparkles,
  Search,
  School,
  Calendar,
  MapPin,
  Phone,
  ExternalLink,
  X,
  Filter,
  Printer,
} from "lucide-react";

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
}

interface PublicWinnersShowcaseProps {
  winners: PublicWinnerItem[];
}

const RANK_ORDER: Record<string, number> = {
  "1ST_PRIZE": 1,
  "2ND_PRIZE": 2,
  "3RD_PRIZE": 3,
  "4TH_PRIZE": 4,
  "CONSOLATION": 5,
  "SPECIAL_ENCOURAGEMENT": 6,
};

const CATEGORY_ORDER: Record<string, number> = {
  "Sub Juniors": 1,
  "Juniors - 1": 2,
  "Juniors - 2": 3,
  "Seniors": 4,
  "Super Seniors": 5,
};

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
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCompetition, setSelectedCompetition] = useState("ALL");
  const [selectedSchool, setSelectedSchool] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedPrize, setSelectedPrize] = useState("ALL");

  const competitionOptions = useMemo(() => {
    const map = new Map<string, { name: string; te: string; count: number }>();
    for (const w of winners) {
      const cur = map.get(w.competition_name_english);
      if (cur) cur.count += 1;
      else map.set(w.competition_name_english, { name: w.competition_name_english, te: w.competition_name_telugu, count: 1 });
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [winners]);

  const schoolOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of winners) {
      map.set(w.institution_name, (map.get(w.institution_name) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [winners]);

  const filteredWinners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return winners.filter((w) => {
      if (selectedCompetition !== "ALL" && w.competition_name_english !== selectedCompetition) {
        return false;
      }
      if (selectedSchool !== "ALL" && w.institution_name !== selectedSchool) {
        return false;
      }
      if (selectedCategory !== "ALL" && w.category_name !== selectedCategory) {
        return false;
      }
      if (selectedPrize !== "ALL" && w.prize_rank !== selectedPrize) {
        return false;
      }
      if (q) {
        const hay = `${w.student_name} ${w.institution_name} ${w.competition_name_english} ${w.competition_name_telugu} ${w.class_name || ""} ${w.category_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [winners, searchQuery, selectedCompetition, selectedSchool, selectedCategory, selectedPrize]);

  const groupedByCompetition = useMemo(() => {
    const map = new Map<
      string,
      {
        nameEnglish: string;
        nameTelugu: string;
        eventDay: number;
        categories: Map<string, PublicWinnerItem[]>;
      }
    >();

    for (const w of filteredWinners) {
      let compGrp = map.get(w.competition_name_english);
      if (!compGrp) {
        compGrp = {
          nameEnglish: w.competition_name_english,
          nameTelugu: w.competition_name_telugu,
          eventDay: w.event_day,
          categories: new Map(),
        };
        map.set(w.competition_name_english, compGrp);
      }
      const catList = compGrp.categories.get(w.category_name) || [];
      catList.push(w);
      compGrp.categories.set(w.category_name, catList);
    }

    const result = Array.from(map.values()).map((c) => {
      const catEntries = Array.from(c.categories.entries())
        .sort(([a], [b]) => (CATEGORY_ORDER[a] || 99) - (CATEGORY_ORDER[b] || 99))
        .map(([catName, items]) => ({
          categoryName: catName,
          items: [...items].sort(
            (x, y) => (RANK_ORDER[x.prize_rank] || 99) - (RANK_ORDER[y.prize_rank] || 99)
          ),
        }));
      return {
        nameEnglish: c.nameEnglish,
        nameTelugu: c.nameTelugu,
        eventDay: c.eventDay,
        total: catEntries.reduce((acc, ct) => acc + ct.items.length, 0),
        categories: catEntries,
      };
    });

    result.sort((a, b) => a.nameEnglish.localeCompare(b.nameEnglish));
    return result;
  }, [filteredWinners]);

  const statsSummary = useMemo(
    () => ({
      total: winners.length,
      first: winners.filter((w) => w.prize_rank === "1ST_PRIZE").length,
      schools: schoolOptions.length,
      competitions: competitionOptions.length,
    }),
    [winners, schoolOptions.length, competitionOptions.length]
  );

  const hasActiveFilters =
    Boolean(searchQuery) ||
    selectedCompetition !== "ALL" ||
    selectedSchool !== "ALL" ||
    selectedCategory !== "ALL" ||
    selectedPrize !== "ALL";

  const resetAllFilters = () => {
    setSearchQuery("");
    setSelectedCompetition("ALL");
    setSelectedSchool("ALL");
    setSelectedCategory("ALL");
    setSelectedPrize("ALL");
  };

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
            >
              <Printer className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">Print Results</span>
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
        {/* Search & Filter Controls */}
        <section className="bg-white rounded-2xl border border-[#EADBC8] p-4 shadow-xs space-y-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#800000]">
              <Filter className="h-3.5 w-3.5" />
              <span>Find Student, School, Competition or Category</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>
                Showing <strong className="text-[#800000]">{filteredWinners.length}</strong> of{" "}
                <strong>{winners.length}</strong> winners
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#EADBC8] text-[#800000] font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
            {/* Search by Name or School */}
            <div className="lg:col-span-4 relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9A7B67]" />
              <input
                type="text"
                placeholder="Search student name or school..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#DECAB2] bg-[#FFFDF9] text-sm font-medium text-[#2B1810] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 focus:border-[#800000]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Competition Filter */}
            <div className="lg:col-span-3">
              <select
                value={selectedCompetition}
                onChange={(e) => setSelectedCompetition(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DECAB2] bg-[#FFFDF9] text-sm font-semibold text-[#2B1810] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 focus:border-[#800000]"
              >
                <option value="ALL">All Competitions ({competitionOptions.length})</option>
                {competitionOptions.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.count})
                  </option>
                ))}
              </select>
            </div>

            {/* School / College Filter */}
            <div className="lg:col-span-3">
              <select
                value={selectedSchool}
                onChange={(e) => setSelectedSchool(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DECAB2] bg-[#FFFDF9] text-sm font-semibold text-[#2B1810] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 focus:border-[#800000]"
              >
                <option value="ALL">All Schools / Colleges ({schoolOptions.length})</option>
                {schoolOptions.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name} ({s.count})
                  </option>
                ))}
              </select>
            </div>

            {/* Category Filter */}
            <div className="lg:col-span-2">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DECAB2] bg-[#FFFDF9] text-sm font-semibold text-[#2B1810] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 focus:border-[#800000]"
              >
                <option value="ALL">All Categories</option>
                <option value="Sub Juniors">Sub Juniors</option>
                <option value="Juniors - 1">Juniors - 1</option>
                <option value="Juniors - 2">Juniors - 2</option>
                <option value="Seniors">Seniors</option>
                <option value="Super Seniors">Super Seniors</option>
              </select>
            </div>
          </div>

          {/* Prize Quick Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {[
              { value: "ALL", label: "All Prizes" },
              { value: "1ST_PRIZE", label: "1st Prize" },
              { value: "2ND_PRIZE", label: "2nd Prize" },
              { value: "3RD_PRIZE", label: "3rd Prize" },
              { value: "4TH_PRIZE", label: "4th Prize" },
              { value: "CONSOLATION", label: "Consolation" },
              { value: "SPECIAL_ENCOURAGEMENT", label: "Special Encouragement" },
            ].map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setSelectedPrize(p.value)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  selectedPrize === p.value
                    ? "bg-[#800000] text-amber-100 shadow-2xs"
                    : "bg-[#FAF7F2] text-[#6B4F3B] hover:bg-[#F3ECE1] border border-[#EADBC8]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </section>

        {/* Results Grouped by Competition & Category */}
        {groupedByCompetition.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EADBC8] p-12 text-center space-y-2">
            <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
            <h3 className="text-base font-bold text-[#2B1810]">No matching winners found</h3>
            <p className="text-xs text-[#7D6352]">
              Try clearing your search or selecting &quot;All Schools&quot; / &quot;All Competitions&quot;.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {groupedByCompetition.map((compGroup) => (
              <section
                key={compGroup.nameEnglish}
                className="bg-white rounded-2xl border border-[#EADBC8] shadow-xs overflow-hidden"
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

                {/* Category Subsections */}
                <div className="divide-y divide-[#F2E7D8]">
                  {compGroup.categories.map((cat) => (
                    <div key={cat.categoryName} className="p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#9A3412] bg-amber-50 border border-amber-200 px-3 py-1 rounded-lg">
                          {cat.categoryName}
                        </h3>
                        <span className="text-xs font-semibold text-[#7D6352]">
                          {cat.items.length} {cat.items.length === 1 ? "Prize" : "Prizes"}
                        </span>
                      </div>

                      {/* Mobile Card View */}
                      <div className="grid grid-cols-1 gap-2.5 md:hidden">
                        {cat.items.map((w) => (
                          <div
                            key={w.id}
                            className="rounded-xl border border-[#EFE3D3] bg-[#FFFDF9] p-3.5 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              {getPrizeBadge(w.prize_rank, w.prize_title_english, w.prize_title_telugu)}
                              {w.class_name && (
                                <span className="text-xs font-bold text-[#7D6352] bg-[#FAF7F2] px-2 py-0.5 rounded-md border border-[#EADBC8]">
                                  Class: {w.class_name}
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

                      {/* Desktop Clean Table */}
                      <div className="hidden md:block">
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
                            {cat.items.map((w) => (
                              <tr key={w.id} className="hover:bg-[#FFF9F0] transition-colors">
                                <td className="py-2.5 px-3 align-middle">
                                  {getPrizeBadge(w.prize_rank, w.prize_title_english, w.prize_title_telugu)}
                                </td>
                                <td className="py-2.5 px-3 align-middle font-bold text-[#2B1810] break-words">
                                  {w.student_name}
                                </td>
                                <td className="py-2.5 px-3 align-middle text-xs font-bold text-[#6B4F3B]">
                                  {w.class_name || "—"}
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
            ))}
          </div>
        )}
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
