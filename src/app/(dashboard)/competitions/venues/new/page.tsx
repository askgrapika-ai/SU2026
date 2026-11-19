"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  ArrowLeft,
  Building,
  Save,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createVenueAction } from "@/lib/competitions/actions";
import { CreateVenueInput } from "@/types/competition";

const VENUE_TYPES = [
  "Auditorium",
  "Seminar Hall",
  "Open Stage",
  "Lecture Hall",
  "Classroom",
  "Activity Room",
  "Dining Area",
  "Other",
];

export default function AddCustomVenuePage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [venueName, setVenueName] = useState("");
  const [venueType, setVenueType] = useState("Auditorium");
  const [customType, setCustomType] = useState("");
  const [venueLocation, setVenueLocation] = useState("");
  const [venueDescription, setVenueDescription] = useState("");

  const [formError, setFormError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setDuplicateWarning(null);

    if (!venueName.trim()) {
      setFormError("Venue Name is required.");
      return;
    }

    startTransition(async () => {
      const selectedType = venueType === "Other" && customType.trim() ? customType.trim() : venueType;

      const input: CreateVenueInput = {
        venue_name: venueName.trim(),
        venue_type: selectedType,
        venue_location: venueLocation.trim() || null,
        venue_description: venueDescription.trim() || null,
      };

      const result = await createVenueAction(input);

      if (result.success) {
        if (result.warning) {
          // Display warning briefly or proceed with toast
          setDuplicateWarning(result.warning);
          setTimeout(() => {
            router.push("/competitions/venues");
          }, 1500);
        } else {
          router.push("/competitions/venues");
        }
      } else {
        setFormError(result.error || "Failed to create custom venue.");
      }
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href="/competitions/venues"
              className="text-xs text-ink-secondary hover:text-[#426C5B] flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="h-3 w-3" />
              Venue Directory
            </Link>
            <span className="text-ink-secondary text-xs">•</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-soft-green text-[#426C5B] border border-[#829B91]/30">
              Manual Creation
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#426C5B]" />
            Add Custom Venue
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Register a designated physical stage, hall, or room for hosting festival competitions.
          </p>
        </div>

        <Link href="/competitions/venues">
          <Button variant="outline" size="sm" className="text-xs h-8 border-border">
            Cancel
          </Button>
        </Link>
      </div>

      {/* Warning/Error Banners */}
      {formError && (
        <div className="p-3.5 rounded-lg border bg-red-50 border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{formError}</span>
        </div>
      )}

      {duplicateWarning && (
        <div className="p-3.5 rounded-lg border bg-amber-50 border-amber-200 text-amber-800 text-xs flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>{duplicateWarning}</span>
        </div>
      )}

      {/* Policy Reminder */}
      <div className="bg-[#F8FAF9] p-4 rounded-xl border border-[#829B91]/30 text-xs text-ink-secondary flex items-start gap-3">
        <HelpCircle className="h-4 w-4 text-[#426C5B] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-semibold text-ink-primary">Custom Venue Policy</div>
          <p>
            No venue names are preloaded or hardcoded into the system. Every venue must be explicitly defined
            by the organizing committee. An auto-generated Venue ID (e.g., <code>VEN-2026-00001</code>) will be
            permanently assigned.
          </p>
        </div>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-border p-6 shadow-xs space-y-6">
        {/* Section 1: Venue Name */}
        <div className="space-y-2">
          <label htmlFor="venueName" className="block text-xs font-semibold text-ink-primary">
            Venue Name <span className="text-red-500">*</span>
          </label>
          <Input
            id="venueName"
            type="text"
            required
            placeholder="e.g., Sri Krishna Auditorium, Sanskrit Bhavan Hall 01, Open Amphitheater"
            value={venueName}
            onChange={(e) => setVenueName(e.target.value)}
            className="text-xs h-10 border-border"
          />
          <p className="text-[11px] text-ink-secondary">
            Provide the complete, official title of this physical space.
          </p>
        </div>

        {/* Section 2: Venue Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label htmlFor="venueType" className="block text-xs font-semibold text-ink-primary">
              Venue Classification / Type <span className="text-red-500">*</span>
            </label>
            <select
              id="venueType"
              value={venueType}
              onChange={(e) => setVenueType(e.target.value)}
              className="w-full h-10 text-xs rounded-md border border-border bg-white px-3 text-ink-primary focus:outline-none focus:ring-1 focus:ring-[#829B91]"
            >
              {VENUE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          {venueType === "Other" && (
            <div className="space-y-2">
              <label htmlFor="customType" className="block text-xs font-semibold text-ink-primary">
                Specify Custom Type <span className="text-red-500">*</span>
              </label>
              <Input
                id="customType"
                type="text"
                placeholder="e.g., Courtyard, Heritage Pavillion"
                value={customType}
                onChange={(e) => setCustomType(e.target.value)}
                className="text-xs h-10 border-border"
              />
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="venueLocation" className="block text-xs font-semibold text-ink-primary">
              Location / Floor / Wing
            </label>
            <Input
              id="venueLocation"
              type="text"
              placeholder="e.g., Ground Floor, Main Block, East Wing"
              value={venueLocation}
              onChange={(e) => setVenueLocation(e.target.value)}
              className="text-xs h-10 border-border"
            />
          </div>
        </div>

        {/* Section 3: Description & Facilities */}
        <div className="space-y-2">
          <label htmlFor="venueDescription" className="block text-xs font-semibold text-ink-primary">
            Description, Capacity & Amenities
          </label>
          <textarea
            id="venueDescription"
            rows={3}
            placeholder="e.g., Air-conditioned hall with 400 seating capacity, dual podium microphones, audio console, and green room."
            value={venueDescription}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setVenueDescription(e.target.value)}
            className="w-full rounded-md border border-border p-2.5 text-xs text-ink-primary focus:outline-none focus:ring-1 focus:ring-[#829B91]"
          />
        </div>

        {/* Form Actions */}
        <div className="pt-4 border-t border-border flex items-center justify-end gap-3">
          <Link href="/competitions/venues">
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
            {isPending ? "Registering Venue..." : "Create Custom Venue"}
          </Button>
        </div>
      </form>
    </div>
  );
}
