"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import {
  Trophy,
  ArrowLeft,
  Calendar,
  Save,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Users,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getCompetitionByIdAction,
  updateCompetitionAction,
  getVenuesAction,
} from "@/lib/competitions/actions";
import {
  CompetitionStatus,
  ParticipationFormat,
  UpdateCompetitionInput,
  Venue,
} from "@/types/competition";
import { StudentCategoryName } from "@/types/student";
import { CATEGORY_CLASSES_MAP, EVENT_DAY_DATES } from "@/lib/competitions/store";

const ALL_CATEGORIES: StudentCategoryName[] = [
  "Sub Juniors",
  "Juniors - 1",
  "Juniors - 2",
  "Seniors",
  "Super Seniors",
];

const STATUS_OPTIONS: CompetitionStatus[] = [
  "SCHEDULED",
  "REGISTRATION_OPEN",
  "CLOSING_SOON",
  "REGISTRATION_CLOSED",
  "LIVE",
  "COMPLETED",
  "CANCELLED",
];

export default function EditCompetitionPage() {
  const router = useRouter();
  const params = useParams();
  const competitionId = params?.id as string;

  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);

  const [competitionCode, setCompetitionCode] = useState("");
  const [nameTelugu, setNameTelugu] = useState("");
  const [nameEnglish, setNameEnglish] = useState("");
  const [description, setDescription] = useState("");
  const [eventDay, setEventDay] = useState<1 | 2 | 3>(1);
  const [participationFormat, setParticipationFormat] = useState<ParticipationFormat>("INDIVIDUAL");
  const [selectedCategories, setSelectedCategories] = useState<StudentCategoryName[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState<string>("");
  const [status, setStatus] = useState<CompetitionStatus>("SCHEDULED");
  const [isActive, setIsActive] = useState<boolean>(true);

  const [venues, setVenues] = useState<Venue[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!competitionId) return;

    Promise.all([
      getCompetitionByIdAction(competitionId),
      getVenuesAction(),
    ]).then(([compRes, venueRes]) => {
      setLoading(false);
      if (compRes.success && "competition" in compRes && compRes.competition) {
        const c = compRes.competition;
        setCompetitionCode(c.competition_code);
        setNameTelugu(c.name_telugu);
        setNameEnglish(c.name_english);
        setDescription(c.description || "");
        setEventDay(c.event_day);
        setParticipationFormat(c.participation_format);
        setSelectedCategories(c.eligible_categories || []);
        setSelectedVenueId(c.venue_id || "");
        setStatus(c.status);
        setIsActive(c.is_active);
      } else {
        setFormError(compRes.error || "Competition not found.");
      }

      if (venueRes.success && venueRes.venues) {
        setVenues(venueRes.venues);
      }
    });
  }, [competitionId]);

  const handleToggleCategory = (cat: StudentCategoryName) => {
    if (selectedCategories.includes(cat)) {
      if (selectedCategories.length === 1) {
        setFormError("At least one eligible category must be selected.");
        return;
      }
      setSelectedCategories(selectedCategories.filter((c) => c !== cat));
    } else {
      setSelectedCategories([...selectedCategories, cat]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!nameEnglish.trim()) {
      setFormError("English Name is required.");
      return;
    }
    if (!nameTelugu.trim()) {
      setFormError("Telugu Name is required.");
      return;
    }
    if (selectedCategories.length === 0) {
      setFormError("At least one category must be selected.");
      return;
    }

    startTransition(async () => {
      const input: UpdateCompetitionInput = {
        name_telugu: nameTelugu.trim(),
        name_english: nameEnglish.trim(),
        description: description.trim(),
        event_day: eventDay,
        participation_format: participationFormat,
        eligible_categories: selectedCategories,
        venue_id: selectedVenueId || null,
        status,
        is_active: isActive,
      };

      const result = await updateCompetitionAction(competitionId, input);
      if (result.success && result.competition) {
        router.push(`/competitions/${result.competition.id}`);
      } else {
        setFormError(result.error || "Failed to update competition.");
      }
    });
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center text-xs text-ink-secondary">
        Loading competition data...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href={`/competitions/${competitionId}`}
              className="text-xs text-ink-secondary hover:text-[#426C5B] flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="h-3 w-3" />
              Competition Dossier
            </Link>
            <span className="text-ink-secondary text-xs">•</span>
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-soft-green/60 text-[#426C5B] border border-[#829B91]/30">
              {competitionCode}
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#426C5B]" />
            Edit Competition: {nameEnglish}
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Modify competition rules, day track, format, category eligibility, and venue assignment.
          </p>
        </div>

        <Link href={`/competitions/${competitionId}`}>
          <Button variant="outline" size="sm" className="text-xs h-8 border-border">
            Cancel
          </Button>
        </Link>
      </div>

      {formError && (
        <div className="p-3.5 rounded-lg border bg-red-50 border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{formError}</span>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-border p-6 shadow-xs space-y-6">
        {/* Immutable Code */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-b border-border pb-5">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-ink-secondary">
              Competition Code (Immutable)
            </label>
            <Input
              value={competitionCode}
              disabled
              className="text-xs h-10 bg-[#F5F7F6] font-mono text-ink-secondary border-border"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-ink-primary">
              Status <span className="text-red-500">*</span>
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CompetitionStatus)}
              className="w-full h-10 text-xs rounded-md border border-border bg-white px-3 text-ink-primary"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 flex flex-col justify-end">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-ink-primary h-10">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-border text-[#426C5B] focus:ring-[#426C5B]"
              />
              <span className="font-medium">Active in Catalog</span>
            </label>
          </div>
        </div>

        {/* Section A: Titles & Description */}
        <div className="border-b border-border pb-5 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5 text-[#426C5B]" />
            A. Titles & Description
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="nameEnglish" className="block text-xs font-semibold text-ink-primary">
                Competition Title (English) <span className="text-red-500">*</span>
              </label>
              <Input
                id="nameEnglish"
                type="text"
                required
                value={nameEnglish}
                onChange={(e) => setNameEnglish(e.target.value)}
                className="text-xs h-10 border-border"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="nameTelugu" className="block text-xs font-semibold text-ink-primary">
                Competition Title (Telugu) <span className="text-red-500">*</span>
              </label>
              <Input
                id="nameTelugu"
                type="text"
                required
                value={nameTelugu}
                onChange={(e) => setNameTelugu(e.target.value)}
                className="text-xs h-10 border-border font-sans"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="description" className="block text-xs font-semibold text-ink-primary">
              Competition Overview & Guidelines
            </label>
            <textarea
              id="description"
              rows={3}
              value={description}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value)}
              className="w-full rounded-md border border-border p-2.5 text-xs text-ink-primary focus:outline-none focus:ring-1 focus:ring-[#829B91]"
            />
          </div>
        </div>

        {/* Section B: Event Scheduling & Format */}
        <div className="border-b border-border pb-5 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#426C5B]" />
            B. Event Track & Format
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink-primary">
                Event Day Track
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setEventDay(d as 1 | 2 | 3)}
                    className={`py-2 px-3 rounded-lg border text-left transition-all ${
                      eventDay === d
                        ? "border-[#426C5B] bg-soft-green/50 text-[#2D5A46] font-semibold"
                        : "border-border bg-white text-ink-secondary hover:bg-muted"
                    }`}
                  >
                    <div className="text-xs font-bold">Day {d}</div>
                    <div className="text-[10px] text-ink-secondary">
                      {EVENT_DAY_DATES[d as 1 | 2 | 3].split(" ")[0]} Dec
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink-primary">
                Participation Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["INDIVIDUAL", "GROUP", "BOTH"] as ParticipationFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setParticipationFormat(fmt)}
                    className={`py-2 px-3 rounded-lg border text-center transition-all ${
                      participationFormat === fmt
                        ? "border-[#426C5B] bg-soft-green/50 text-[#2D5A46] font-semibold"
                        : "border-border bg-white text-ink-secondary hover:bg-muted"
                    }`}
                  >
                    <div className="text-xs font-bold capitalize">
                      {fmt.toLowerCase()}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Section C: Category Eligibility */}
        <div className="border-b border-border pb-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#426C5B]" />
              C. Eligible Categories
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {ALL_CATEGORIES.map((cat) => {
              const isChecked = selectedCategories.includes(cat);
              const classes = CATEGORY_CLASSES_MAP[cat] || [];
              return (
                <div
                  key={cat}
                  onClick={() => handleToggleCategory(cat)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    isChecked
                      ? "border-[#426C5B] bg-[#F5F8F6] text-ink-primary"
                      : "border-border bg-white text-ink-secondary hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-xs">{cat}</span>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleCategory(cat)}
                      className="h-4 w-4 rounded border-border text-[#426C5B] focus:ring-[#426C5B]"
                    />
                  </div>
                  <div className="text-[10px] text-ink-secondary">
                    {classes.join(", ")}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section D: Custom Venue */}
        <div className="border-b border-border pb-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#426C5B]" />
            D. Custom Venue Assignment
          </h2>

          {venues.length === 0 ? (
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-900">
              No venues created yet. Add a venue to continue.
            </div>
          ) : (
            <select
              value={selectedVenueId}
              onChange={(e) => setSelectedVenueId(e.target.value)}
              className="w-full h-10 text-xs rounded-md border border-border bg-white px-3 text-ink-primary"
            >
              <option value="">-- No Venue Assigned --</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.venue_name} ({v.venue_code}) — {v.venue_type}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Submit Actions */}
        <div className="pt-2 flex items-center justify-end gap-3">
          <Link href={`/competitions/${competitionId}`}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              className="text-xs h-9 border-border"
            >
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            disabled={isPending}
            className="bg-[#426C5B] hover:bg-[#335346] text-white text-xs h-9 px-5 shadow-xs"
          >
            <Save className="h-3.5 w-3.5 mr-1.5" />
            {isPending ? "Saving Changes..." : "Save Competition"}
          </Button>
        </div>
      </form>
    </div>
  );
}
