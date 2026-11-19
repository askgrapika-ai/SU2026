"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  Layers,
  ArrowLeft,
  Trophy,
  Save,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Info,
  Calendar,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getCompetitionsAction,
  updateCompetitionEligibilityAction,
} from "@/lib/competitions/actions";
import { Competition } from "@/types/competition";
import { StudentCategoryName } from "@/types/student";
import { CATEGORY_CLASSES_MAP } from "@/lib/competitions/store";

const ALL_CATEGORIES: StudentCategoryName[] = [
  "Sub Juniors",
  "Juniors - 1",
  "Juniors - 2",
  "Seniors",
  "Super Seniors",
];

export default function EligibilityManagementPage() {
  const [isPending, startTransition] = useTransition();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [activeDayFilter, setActiveDayFilter] = useState<"ALL" | 1 | 2 | 3>("ALL");

  // Local state for interactive editing matrix: record of compId -> Set of categories
  const [eligibilityMap, setEligibilityMap] = useState<Record<string, Set<StudentCategoryName>>>({});
  const [dirtyCompetitions, setDirtyCompetitions] = useState<Set<string>>(new Set());
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadCatalog = () => {
    startTransition(async () => {
      const res = await getCompetitionsAction({ limit: 50 });
      if (res.success && res.competitions) {
        setCompetitions(res.competitions);

        const initialMap: Record<string, Set<StudentCategoryName>> = {};
        res.competitions.forEach((c) => {
          initialMap[c.id] = new Set(c.eligible_categories || []);
        });
        setEligibilityMap(initialMap);
        setDirtyCompetitions(new Set());
      }
    });
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const handleCellToggle = (competitionId: string, category: StudentCategoryName) => {
    setEligibilityMap((prev) => {
      const currentSet = new Set(prev[competitionId] || []);
      if (currentSet.has(category)) {
        if (currentSet.size === 1) {
          setActionMessage({
            type: "error",
            text: "A competition must have at least one eligible category.",
          });
          return prev;
        }
        currentSet.delete(category);
      } else {
        currentSet.add(category);
      }

      setDirtyCompetitions((prevDirty) => new Set(prevDirty).add(competitionId));
      return {
        ...prev,
        [competitionId]: currentSet,
      };
    });
  };

  const handleSaveAllChanges = () => {
    if (dirtyCompetitions.size === 0) return;

    startTransition(async () => {
      let savedCount = 0;
      let errorCount = 0;

      for (const compId of Array.from(dirtyCompetitions)) {
        const categories = Array.from(eligibilityMap[compId] || []);
        const res = await updateCompetitionEligibilityAction(compId, categories);
        if (res.success) {
          savedCount++;
        } else {
          errorCount++;
        }
      }

      if (errorCount === 0) {
        setActionMessage({
          type: "success",
          text: `Successfully updated eligibility matrix for ${savedCount} competition(s).`,
        });
        setDirtyCompetitions(new Set());
        loadCatalog();
        setTimeout(() => setActionMessage(null), 4000);
      } else {
        setActionMessage({
          type: "error",
          text: `Saved ${savedCount} competitions, but encountered errors on ${errorCount}.`,
        });
      }
    });
  };

  const handleReset = () => {
    loadCatalog();
    setActionMessage(null);
  };

  const filteredCompetitions = competitions.filter((c) => {
    if (activeDayFilter === "ALL") return true;
    return c.event_day === activeDayFilter;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href="/competitions"
              className="text-xs text-ink-secondary hover:text-[#426C5B] flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="h-3 w-3" />
              All Competitions
            </Link>
            <span className="text-ink-secondary text-xs">•</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-soft-green text-[#426C5B] border border-[#829B91]/30">
              Rule Management
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
            <Layers className="h-6 w-6 text-[#426C5B]" />
            Competition Eligibility Matrix
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Configure category and grade level eligibility rules across all 14 official festival competitions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {dirtyCompetitions.size > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              disabled={isPending}
              className="text-xs h-9 border-border"
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Reset Matrix
            </Button>
          )}
          <Button
            size="sm"
            onClick={handleSaveAllChanges}
            disabled={isPending || dirtyCompetitions.size === 0}
            className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-9 shadow-xs"
          >
            <Save className="mr-1.5 h-3.5 w-3.5" />
            {isPending
              ? "Saving Rules..."
              : dirtyCompetitions.size > 0
              ? `Save ${dirtyCompetitions.size} Changes`
              : "Matrix Synced"}
          </Button>
        </div>
      </div>

      {/* Notifications */}
      {actionMessage && (
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-center gap-2 ${
            actionMessage.type === "success"
              ? "bg-[#F0F8F4] border-[#829B91]/40 text-[#2D5A46]"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {actionMessage.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#426C5B]" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Category Grade Mappings Legend Banner */}
      <div className="bg-white p-5 rounded-xl border border-border shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-secondary">
          <Info className="h-4 w-4 text-[#426C5B]" />
          Category to Class/Grade Level Mapping Reference
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          {ALL_CATEGORIES.map((cat) => (
            <div
              key={cat}
              className="p-3 rounded-lg border border-border bg-[#FAFCFB] space-y-1"
            >
              <div className="font-bold text-xs text-[#426C5B]">{cat}</div>
              <div className="text-[11px] text-ink-secondary leading-tight">
                {CATEGORY_CLASSES_MAP[cat].join(", ")}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Matrix Card */}
      <div className="bg-white rounded-xl border border-border shadow-xs overflow-hidden">
        {/* Day Filters Row */}
        <div className="p-4 border-b border-border bg-[#FAFCFB] flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-ink-secondary mr-1">Filter Track:</span>
            <button
              onClick={() => setActiveDayFilter("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeDayFilter === "ALL"
                  ? "bg-[#426C5B] text-white"
                  : "bg-white border border-border text-ink-secondary hover:text-ink-primary"
              }`}
            >
              All Days (14)
            </button>
            <button
              onClick={() => setActiveDayFilter(1)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeDayFilter === 1
                  ? "bg-blue-600 text-white"
                  : "bg-white border border-border text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Day 1 (5 Contests)
            </button>
            <button
              onClick={() => setActiveDayFilter(2)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeDayFilter === 2
                  ? "bg-amber-600 text-white"
                  : "bg-white border border-border text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Day 2 (4 Contests)
            </button>
            <button
              onClick={() => setActiveDayFilter(3)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeDayFilter === 3
                  ? "bg-emerald-600 text-white"
                  : "bg-white border border-border text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Day 3 (5 Contests)
            </button>
          </div>

          <div className="text-xs text-ink-secondary">
            Click any checkbox to toggle eligibility. Remember to click <b>Save Changes</b>.
          </div>
        </div>

        {/* Matrix Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-ink-primary border-collapse">
            <thead>
              <tr className="border-b border-border bg-[#F5F7F6] text-ink-secondary font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 w-28">Code</th>
                <th className="py-3 px-4">Competition</th>
                <th className="py-3 px-4 text-center">Day Track</th>
                <th className="py-3 px-4 text-center">Format</th>
                {ALL_CATEGORIES.map((cat) => (
                  <th key={cat} className="py-3 px-3 text-center">
                    <div>{cat}</div>
                    <div className="text-[9px] font-normal text-ink-secondary lowercase">
                      {cat.includes("Juniors") ? "schools" : cat === "Sub Juniors" ? "primary" : "colleges"}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredCompetitions.map((comp) => {
                const compEligibleSet = eligibilityMap[comp.id] || new Set();
                const isDirty = dirtyCompetitions.has(comp.id);

                return (
                  <tr
                    key={comp.id}
                    className={`hover:bg-[#F9FAF9] transition-colors ${
                      isDirty ? "bg-amber-50/40" : ""
                    }`}
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-[#426C5B]">
                      <Link href={`/competitions/${comp.id}`} className="hover:underline">
                        {comp.competition_code}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-ink-primary text-xs">
                        {comp.name_english}
                      </div>
                      <div className="text-[11px] text-[#426C5B] font-medium font-sans">
                        {comp.name_telugu}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                          comp.event_day === 1
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : comp.event_day === 2
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        Day {comp.event_day}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span className="text-[10px] text-ink-secondary font-medium">
                        {comp.participation_format}
                      </span>
                    </td>

                    {/* 5 Category Checkbox Columns */}
                    {ALL_CATEGORIES.map((cat) => {
                      const isEligible = compEligibleSet.has(cat);
                      return (
                        <td
                          key={cat}
                          onClick={() => handleCellToggle(comp.id, cat)}
                          className={`py-3.5 px-3 text-center cursor-pointer transition-colors ${
                            isEligible ? "bg-[#F0F6F2]/50 hover:bg-[#E5EFE9]" : "hover:bg-gray-100"
                          }`}
                        >
                          <div className="flex items-center justify-center">
                            <input
                              type="checkbox"
                              checked={isEligible}
                              onChange={() => handleCellToggle(comp.id, cat)}
                              className="h-4 w-4 rounded border-border text-[#426C5B] focus:ring-[#426C5B]"
                            />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Matrix Footer */}
        <div className="p-4 border-t border-border bg-[#FAFCFB] flex items-center justify-between text-xs text-ink-secondary">
          <div>
            Showing <span className="font-semibold text-ink-primary">{filteredCompetitions.length}</span> competitions
            {dirtyCompetitions.size > 0 && (
              <span className="ml-2 text-amber-700 font-semibold">
                • {dirtyCompetitions.size} unsaved changes
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={handleSaveAllChanges}
              disabled={isPending || dirtyCompetitions.size === 0}
              className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-8 shadow-xs"
            >
              <Save className="mr-1.5 h-3.5 w-3.5" />
              Save Matrix Changes
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
