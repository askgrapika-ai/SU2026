"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Trophy,
  Award,
  Medal,
  Sparkles,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";
import { PublicDisplayPayload } from "@/types/display";
import {
  compareWinnersWithinCompetition,
  getWinnerSectionInfo,
} from "@/lib/winners/grouping";

interface UnifiedLiveDisplayViewProps {
  initialData: PublicDisplayPayload;
}

type WinnerEntry = NonNullable<PublicDisplayPayload["winners"]>[number];

interface CompetitionSlide {
  key: string;
  competitionCode: string;
  competitionNameEnglish: string;
  competitionNameTelugu: string;
  eventDay: number;
  winners: WinnerEntry[];
}

function getPrizeBadge(rank: string, titleEn: string, titleTe: string) {
  switch (rank) {
    case "1ST_PRIZE":
      return (
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-black bg-amber-400/20 text-amber-200 border border-amber-400/60 shadow-sm">
          <Trophy className="w-4 h-4 text-amber-300 fill-amber-400 shrink-0" />
          <span>1st Prize • {titleTe || "ప్రథమ"}</span>
        </span>
      );
    case "2ND_PRIZE":
      return (
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-black bg-slate-200/15 text-slate-100 border border-slate-300/50">
          <Medal className="w-4 h-4 text-slate-300 shrink-0" />
          <span>2nd Prize • {titleTe || "ద్వితీయ"}</span>
        </span>
      );
    case "3RD_PRIZE":
      return (
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-black bg-orange-400/20 text-orange-200 border border-orange-400/50">
          <Award className="w-4 h-4 text-orange-300 shrink-0" />
          <span>3rd Prize • {titleTe || "తృతీయ"}</span>
        </span>
      );
    case "4TH_PRIZE":
      return (
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-bold bg-indigo-400/20 text-indigo-200 border border-indigo-400/50">
          <Award className="w-4 h-4 text-indigo-300 shrink-0" />
          <span>4th Prize</span>
        </span>
      );
    case "SPECIAL_ENCOURAGEMENT":
      return (
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-bold bg-purple-400/20 text-purple-200 border border-purple-400/50">
          <Sparkles className="w-4 h-4 text-purple-300 shrink-0" />
          <span>Special Encouragement</span>
        </span>
      );
    case "SPECIAL_APPRECIATION":
      return (
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-bold bg-fuchsia-400/20 text-fuchsia-200 border border-fuchsia-400/50">
          <Sparkles className="w-4 h-4 text-fuchsia-300 shrink-0" />
          <span>Special Appreciation</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-bold bg-emerald-400/15 text-emerald-200 border border-emerald-400/40">
          <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>{titleEn || "Consolation Prize"}</span>
        </span>
      );
  }
}

export function UnifiedLiveDisplayView({ initialData }: UnifiedLiveDisplayViewProps) {
  const [data, setData] = useState<PublicDisplayPayload>(initialData);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTimeIST, setCurrentTimeIST] = useState("");
  const [slideProgress, setSlideProgress] = useState(0);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Build ordered competition slides from declared winners
  const competitionSlides = useMemo<CompetitionSlide[]>(() => {
    const list = data.winners || [];
    const grouped = new Map<string, CompetitionSlide>();

    for (const w of list) {
      const key = w.competition_name_english;
      let slide = grouped.get(key);
      if (!slide) {
        slide = {
          key,
          competitionCode: w.competition_code || "",
          competitionNameEnglish: w.competition_name_english,
          competitionNameTelugu: w.competition_name_telugu,
          eventDay: w.event_day,
          winners: [],
        };
        grouped.set(key, slide);
      }
      slide.winners.push(w);
    }

    const slides = Array.from(grouped.values());
    for (const s of slides) {
      s.winners.sort(compareWinnersWithinCompetition);
    }
    slides.sort((a, b) =>
      a.eventDay !== b.eventDay
        ? a.eventDay - b.eventDay
        : a.competitionCode.localeCompare(b.competitionCode, undefined, { numeric: true })
    );
    return slides;
  }, [data.winners]);

  const totalSlides = competitionSlides.length;
  const safeSlideIndex = totalSlides > 0 ? slideIndex % totalSlides : 0;
  const activeSlide = totalSlides > 0 ? competitionSlides[safeSlideIndex] : null;

  // Live clock
  useEffect(() => {
    const tick = () => {
      setCurrentTimeIST(
        new Date().toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  // Poll live winners periodically without resetting active slide
  const refreshWinners = useCallback(async () => {
    try {
      const res = await fetch("/api/display/live-data", { cache: "no-store" });
      if (!res.ok) return;
      const payload: PublicDisplayPayload = await res.json();
      setData(payload);
    } catch {
      // ignore transient network glitches on LED board
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(refreshWinners, 15000);
    return () => clearInterval(interval);
  }, [refreshWinners]);

  const goNextSlide = useCallback(() => {
    if (totalSlides <= 1) return;
    setSlideIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goPrevSlide = useCallback(() => {
    if (totalSlides <= 1) return;
    setSlideIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  // Auto-scroll long competition rosters smoothly with subpixel accumulator,
  // hold comfortably at top & bottom, then advance to the next competition only after scroll completes
  const activeSlideKey = activeSlide?.key || "";
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTop = 0;
    }
    setSlideProgress(0);

    if (isPaused || !activeSlideKey || totalSlides === 0) return;

    let rafId: number | null = null;
    let lastTs = performance.now();
    let elapsedAtStart = 0;
    let elapsedAtEnd = 0;
    let nonScrollElapsed = 0;
    let virtualScrollTop = 0;
    const START_HOLD_MS = 4000;
    const END_HOLD_MS = 4000;
    const FIXED_SLIDE_MS = 14000;
    const SCROLL_SPEED_PX_PER_SEC = 28;

    const step = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - lastTs));
      lastTs = now;

      const el = scrollContainerRef.current;
      if (!el) {
        rafId = requestAnimationFrame(step);
        return;
      }

      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);

      if (maxScroll <= 4) {
        // Fits on screen cleanly without vertical scrolling -> hold 14s then advance
        nonScrollElapsed += dt;
        setSlideProgress(Math.min(100, (nonScrollElapsed / FIXED_SLIDE_MS) * 100));
        if (nonScrollElapsed >= FIXED_SLIDE_MS) {
          goNextSlide();
          return;
        }
      } else {
        // Overflows viewport -> hold 4s at top -> slow vertical scroll to bottom -> hold 4s -> advance
        if (elapsedAtStart < START_HOLD_MS) {
          elapsedAtStart += dt;
          setSlideProgress(0);
        } else if (virtualScrollTop < maxScroll) {
          virtualScrollTop = Math.min(
            maxScroll,
            virtualScrollTop + (SCROLL_SPEED_PX_PER_SEC * dt) / 1000
          );
          el.scrollTop = virtualScrollTop;
          setSlideProgress(Math.min(100, (virtualScrollTop / maxScroll) * 100));
        } else {
          el.scrollTop = maxScroll;
          elapsedAtEnd += dt;
          setSlideProgress(100);
          if (elapsedAtEnd >= END_HOLD_MS) {
            goNextSlide();
            return;
          }
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [safeSlideIndex, activeSlideKey, isPaused, totalSlides, goNextSlide]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goNextSlide();
      else if (e.key === "ArrowLeft") goPrevSlide();
      else if (e.key === " ") {
        e.preventDefault();
        setIsPaused((p) => !p);
      } else if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      window.removeEventListener("keydown", onKey);
    };
  }, [goNextSlide, goPrevSlide, toggleFullscreen]);

  return (
    <div className="h-screen w-screen overflow-hidden bg-gradient-to-br from-[#2a0404] via-[#170303] to-[#0b0202] text-white flex flex-col font-sans select-none">
      {/* Compact Header Bar */}
      <header className="shrink-0 border-b border-amber-500/30 bg-black/40 backdrop-blur-md px-5 sm:px-8 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center shadow-lg shrink-0">
            <Trophy className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300/90 truncate">
              {data.eventInfo.organization} • Official Winners LED Display
            </div>
            <h1 className="text-lg sm:text-2xl font-black tracking-tight text-white truncate">
              {data.eventInfo.nameEnglish}{" "}
              <span className="font-telugu text-amber-300 font-bold text-base sm:text-xl ml-1">
                ({data.eventInfo.nameTelugu})
              </span>
            </h1>
          </div>
        </div>

        {/* Right Controls & Clock */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden md:flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3.5 py-1.5 mr-1">
            <Clock className="h-4 w-4 text-amber-400" />
            <span className="font-mono font-black text-base text-amber-200">
              {currentTimeIST || "--:--:--"}
            </span>
          </div>

          <button
            type="button"
            onClick={goPrevSlide}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 transition-colors"
            title="Previous Competition (Left Arrow)"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold flex items-center gap-1.5 transition-colors"
            title="Pause / Resume Auto-Slide (Space)"
          >
            {isPaused ? (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Resume</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">Auto-Slide</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={goNextSlide}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 transition-colors"
            title="Next Competition (Right Arrow)"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 transition-colors"
            title="Toggle Fullscreen (F)"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Auto-Sliding Competition Winners Showcase */}
      {!activeSlide ? (
        <main className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <Trophy className="h-16 w-16 text-amber-400/60 mb-4" />
          <h2 className="text-2xl sm:text-3xl font-black text-amber-200">
            Winners Announcement Coming Up
          </h2>
          <p className="text-sm text-amber-100/70 mt-2">
            Official competition winners will appear here automatically.
          </p>
        </main>
      ) : (
        <main className="flex-1 min-h-0 flex flex-col max-w-[1800px] w-full mx-auto px-4 sm:px-8 py-4 gap-3.5">
          {/* Active Competition Slide Banner */}
          <div className="shrink-0 bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-transparent border border-amber-400/40 rounded-2xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                Winners List • Competition {safeSlideIndex + 1} of {totalSlides}
              </div>
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight mt-0.5 flex flex-wrap items-baseline gap-3">
                <span>{activeSlide.competitionNameEnglish}</span>
                <span className="font-telugu text-xl sm:text-3xl font-bold text-amber-300">
                  ({activeSlide.competitionNameTelugu})
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-sm shadow">
                {activeSlide.winners.length}{" "}
                {activeSlide.winners.length === 1 ? "Winner" : "Winners"}
              </span>
            </div>
          </div>

          {/* Slide Progress Bar */}
          <div className="shrink-0 w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-amber-200 transition-all duration-150"
              style={{ width: `${slideProgress}%` }}
            />
          </div>

          {/* Auto-Scrolling Winners Table (No Token Number Shown) */}
          <div
            ref={scrollContainerRef}
            className="flex-1 min-h-0 overflow-y-auto rounded-2xl border border-white/15 bg-black/35 backdrop-blur-sm shadow-2xl [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
          >
            <table className="w-full table-fixed text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-[#2a0909] border-b border-amber-500/40 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-amber-200">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6 w-[22%]">Prize Allocated</th>
                  <th className="py-3.5 px-4 sm:px-6 w-[30%]">Participant Name</th>
                  <th className="py-3.5 px-4 sm:px-6 w-[18%]">Class</th>
                  <th className="py-3.5 px-4 sm:px-6 w-[30%]">School / College</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {activeSlide.winners.map((w, idx) => {
                  const sec = getWinnerSectionInfo(w);
                  const prevSec = idx > 0 ? getWinnerSectionInfo(activeSlide.winners[idx - 1]) : null;
                  const showDivider = sec.showSectionHeader && (!prevSec || prevSec.sectionKey !== sec.sectionKey);

                  return (
                    <React.Fragment key={w.id}>
                      {showDivider && (
                        <tr className="bg-amber-500/15 border-y border-amber-400/25">
                          <td colSpan={4} className="py-2 px-4 sm:px-6 text-xs sm:text-sm font-black uppercase tracking-wider text-amber-300">
                            {sec.sectionLabel}
                          </td>
                        </tr>
                      )}
                      <tr className="hover:bg-white/5 transition-colors">
                        <td className="py-3 px-4 sm:px-6 align-middle">
                          {getPrizeBadge(w.prize_rank, w.prize_title_english, w.prize_title_telugu)}
                        </td>
                        <td className="py-3 px-4 sm:px-6 align-middle">
                          <div className="text-base sm:text-lg font-black text-white leading-snug break-words">
                            {w.student_name}
                          </div>
                        </td>
                        <td className="py-3 px-4 sm:px-6 align-middle">
                          <div className="text-sm sm:text-base font-bold text-amber-100">
                            {sec.displayClassOrType}
                          </div>
                          {!sec.hideCategoryLabel && w.class_name && w.class_name !== w.category_name && (
                            <div className="text-xs text-amber-300/75 font-medium">
                              {w.category_name}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 sm:px-6 align-middle">
                          <div className="text-sm sm:text-base font-bold text-slate-100 break-words">
                            {w.institution_name}
                          </div>
                        </td>
                      </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Slide Navigation Dots */}
          {totalSlides > 1 && (
            <div className="shrink-0 flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
              {competitionSlides.map((s, idx) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  title={s.competitionNameEnglish}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                    idx === safeSlideIndex
                      ? "bg-amber-400 text-slate-950 shadow-sm"
                      : "bg-white/10 text-amber-100/70 hover:bg-white/20"
                  }`}
                >
                  {s.competitionNameEnglish}
                </button>
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  );
}
