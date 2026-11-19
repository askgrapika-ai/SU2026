"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Trophy,
  ArrowLeft,
  Users,
  Layers,
  GraduationCap,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_CLASSES_MAP } from "@/lib/competitions/store";
import { StudentCategoryName } from "@/types/student";
import { getCompetitionsAction } from "@/lib/competitions/actions";
import { Competition } from "@/types/competition";

interface CategoryInfo {
  name: StudentCategoryName;
  ageBracket: string;
  gradeLevels: string[];
  educationStage: string;
  description: string;
}

const CATEGORY_PROFILES: CategoryInfo[] = [
  {
    name: "Sub Juniors",
    ageBracket: "4 – 7 Years",
    gradeLevels: ["LKG", "UKG", "1st Grade", "2nd Grade"],
    educationStage: "Early Childhood & Foundational Stage",
    description: "Designed for young primary learners participating in shloka recitation, nursery rhymes, and foundational cultural chanting.",
  },
  {
    name: "Juniors - 1",
    ageBracket: "8 – 10 Years",
    gradeLevels: ["3rd Grade", "4th Grade", "5th Grade"],
    educationStage: "Preparatory Primary Stage",
    description: "Focuses on developing vocal and oratorical skills in Telugu and Sanskrit, patriotic singing, and elementary storytelling.",
  },
  {
    name: "Juniors - 2",
    ageBracket: "11 – 13 Years",
    gradeLevels: ["6th Grade", "7th Grade", "8th Grade"],
    educationStage: "Middle School Stage",
    description: "Fosters deeper cultural arts, folk songs, classical solo dance, traditional Telugu speech, and Bhagavad Geeta chapter recitation.",
  },
  {
    name: "Seniors",
    ageBracket: "14 – 17 Years",
    gradeLevels: ["9th Grade", "10th Grade", "Intermediate 1st Year", "Intermediate 2nd Year"],
    educationStage: "Secondary & Higher Secondary Stage",
    description: "Rigorous evaluation in Indian heritage quiz, cultural essay composition, Burrakatha narrative performance, and classical dance forms.",
  },
  {
    name: "Super Seniors",
    ageBracket: "18 – 25 Years",
    gradeLevels: ["Degree (UG)", "Post-Graduate (PG)", "Engineering", "Professional Degrees"],
    educationStage: "Collegiate & University Stage",
    description: "Advanced intellectual discourses, Sanskrit shastra chanting, youth inspirational oratory (Prerana), and research essay writing.",
  },
];

export default function CompetitionCategoriesPage() {
  const [competitions, setCompetitions] = useState<Competition[]>([]);

  useEffect(() => {
    getCompetitionsAction({ limit: 50 }).then((res) => {
      if (res.success && res.competitions) {
        setCompetitions(res.competitions);
      }
    });
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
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
              Age & Grade Classification
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
            <Users className="h-6 w-6 text-[#426C5B]" />
            Student Age Categories & Grade Standards
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            The 5 official age brackets and grade level classifications governing eligibility across all festival contests.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/competitions/eligibility">
            <Button size="sm" className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-9 shadow-xs">
              <Layers className="mr-1.5 h-3.5 w-3.5" />
              Manage Eligibility Matrix
            </Button>
          </Link>
        </div>
      </div>

      {/* 5 Category Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {CATEGORY_PROFILES.map((cat, idx) => {
          const eligibleCount = competitions.filter((c) =>
            c.eligible_categories.includes(cat.name)
          ).length;

          return (
            <div
              key={cat.name}
              className="bg-white rounded-xl border border-border p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-[#829B91] transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-soft-green/60 text-[#2D5A46] border border-[#829B91]/30">
                    Category {idx + 1}
                  </span>
                  <span className="text-xs font-semibold text-ink-secondary">
                    {cat.ageBracket}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-ink-primary">
                    {cat.name}
                  </h3>
                  <div className="text-xs font-medium text-[#426C5B]">
                    {cat.educationStage}
                  </div>
                </div>

                <p className="text-xs text-ink-secondary leading-relaxed">
                  {cat.description}
                </p>

                <div className="pt-2 border-t border-border">
                  <div className="text-[11px] font-semibold text-ink-secondary mb-1.5">
                    Permitted Class / Grade Levels:
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {cat.gradeLevels.map((lvl) => (
                      <span
                        key={lvl}
                        className="px-2 py-0.5 text-[10px] rounded bg-[#F5F7F6] text-ink-primary border border-border"
                      >
                        {lvl}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-between">
                <div className="text-xs">
                  <span className="font-bold text-[#426C5B]">{eligibleCount}</span>{" "}
                  <span className="text-ink-secondary">Contests Available</span>
                </div>
                <Link
                  href={`/competitions?category=${encodeURIComponent(cat.name)}`}
                  className="text-xs text-[#426C5B] hover:underline flex items-center gap-0.5 font-medium"
                >
                  View Contests
                  <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
