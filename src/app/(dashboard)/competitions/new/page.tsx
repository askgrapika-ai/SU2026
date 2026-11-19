"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Trophy,
  ArrowLeft,
  Calendar,
  Save,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Plus,
  Users,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createCompetitionAction,
  getVenuesAction,
} from "@/lib/competitions/actions";
import {
  CreateCompetitionInput,
  ParticipationFormat,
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

export default function AddCompetitionPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [nameTelugu, setNameTelugu] = useState("");
  const [nameEnglish, setNameEnglish] = useState("");
  const [description, setDescription] = useState("");
  const [eventDay, setEventDay] = useState<1 | 2 | 3>(1);
  const [participationFormat, setParticipationFormat] = useState<ParticipationFormat>("INDIVIDUAL");
  const [selectedCategories, setSelectedCategories] = useState<StudentCategoryName[]>([
    "Sub Juniors",
    "Juniors - 1",
    "Juniors - 2",
  ]);
  const [selectedVenueId, setSelectedVenueId] = useState<string>("");
  const [isActive, setIsActive] = useState<boolean>(true);

  // Available custom venues from database
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loadingVenues, setLoadingVenues] = useState<boolean>(true);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    getVenuesAction().then((res) => {
      setLoadingVenues(false);
      if (res.success && res.venues) {
        setVenues(res.venues);
      }
    });
  }, []);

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
      setFormError("Please select at least one eligible student category.");
      return;
    }

    startTransition(async () => {
      const input: CreateCompetitionInput = {
        name_telugu: nameTelugu.trim(),
        name_english: nameEnglish.trim(),
        description: description.trim(),
        event_day: eventDay,
        participation_format: participationFormat,
        eligible_categories: selectedCategories,
        venue_id: selectedVenueId || null,
        is_active: isActive,
      };

      const result = await createCompetitionAction(input);
      if (result.success && result.competition) {
        router.push(`/competitions/${result.competition.id}`);
      } else {
        setFormError(result.error || "Failed to create competition.");
      }
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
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
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-soft-green text-[#426C5B] border border-[#829B91]/30">
              New Competition
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#426C5B]" />
            Add Competition to Catalog
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Configure a new contest track, participation criteria, category eligibility rules, and custom venue assignment.
          </p>
        </div>

        <Link href="/competitions">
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
        {/* Section A: Competition Names */}
        <div className="border-b border-border pb-5 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5 text-[#426C5B]" />
            A. Competition Identification & Titles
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
                placeholder="e.g., Patriotic Songs (Solo)"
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
                placeholder="e.g., దేశభక్తి గీతాలు"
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
              placeholder="Provide a detailed description of topics, singing style, accompaniment rules, or performance requirements."
              value={description}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value)}
              className="w-full rounded-md border border-border p-2.5 text-xs text-ink-primary focus:outline-none focus:ring-1 focus:ring-[#829B91]"
            />
          </div>
        </div>

        {/* Section B: Event Scheduling */}
        <div className="border-b border-border pb-5 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#426C5B]" />
            B. Event Day & Participation Format
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink-primary">
                Event Day Track <span className="text-red-500">*</span>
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
                      {EVENT_DAY_DATES[d as 1 | 2 | 3].split(" ")[0]} Dec 2026
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink-primary">
                Participation Format <span className="text-red-500">*</span>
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
                    <div className="text-[10px] text-ink-secondary">
                      {fmt === "INDIVIDUAL" ? "Single entry" : fmt === "GROUP" ? "Team based" : "Flex entry"}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Section C: Category Eligibility Matrix */}
        <div className="border-b border-border pb-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#426C5B]" />
              C. Eligible Student Categories
            </h2>
            <span className="text-[11px] text-ink-secondary">
              Select all categories permitted to compete
            </span>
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

        {/* Section D: Custom Venue Assignment */}
        <div className="border-b border-border pb-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#426C5B]" />
              D. Custom Venue Assignment
            </h2>
            <Link
              href="/competitions/venues/new"
              className="text-xs text-[#426C5B] hover:underline flex items-center gap-1"
            >
              <Plus className="h-3 w-3" />
              Add Custom Venue
            </Link>
          </div>

          {loadingVenues ? (
            <div className="text-xs text-ink-secondary py-2">Loading venues...</div>
          ) : venues.length === 0 ? (
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 text-amber-900 text-xs space-y-2">
              <div className="font-bold flex items-center gap-2 text-amber-900">
                <Info className="h-4 w-4 text-amber-700 shrink-0" />
                No venues created yet. Add a venue to continue.
              </div>
              <p className="text-[11px] text-amber-800">
                In strict compliance with festival rules, no default venue names are preloaded into the system.
                You may create the competition now and assign a venue later, or create a custom venue right now.
              </p>
              <div className="pt-1">
                <Link href="/competitions/venues/new">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-amber-400 bg-white text-amber-900 hover:bg-amber-100 text-xs h-7"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Create Custom Venue Now
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <select
                id="selectedVenue"
                value={selectedVenueId}
                onChange={(e) => setSelectedVenueId(e.target.value)}
                className="w-full h-10 text-xs rounded-md border border-border bg-white px-3 text-ink-primary focus:outline-none focus:ring-1 focus:ring-[#829B91]"
              >
                <option value="">-- No Venue Assigned (Assign Later) --</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.venue_name} ({v.venue_code}) — {v.venue_type} {v.venue_location ? `· ${v.venue_location}` : ""}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-ink-secondary">
                Select from authorized custom venues registered for the festival.
              </p>
            </div>
          )}
        </div>

        {/* Section E: Active Status & Submit */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
          <label className="flex items-center gap-2 cursor-pointer text-xs text-ink-primary">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-border text-[#426C5B] focus:ring-[#426C5B]"
            />
            <span className="font-medium">Activate immediately for festival registration</span>
          </label>

          <div className="flex items-center gap-3">
            <Link href="/competitions">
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
              {isPending ? "Creating Competition..." : "Create Competition"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
