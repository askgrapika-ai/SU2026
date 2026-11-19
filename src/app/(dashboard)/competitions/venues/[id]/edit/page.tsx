"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import {
  MapPin,
  ArrowLeft,
  Save,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getVenueByIdAction, updateVenueAction } from "@/lib/competitions/actions";
import { UpdateVenueInput, VenueStatus } from "@/types/competition";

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

export default function EditCustomVenuePage() {
  const router = useRouter();
  const params = useParams();
  const venueId = params?.id as string;

  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);

  const [venueCode, setVenueCode] = useState("");
  const [venueName, setVenueName] = useState("");
  const [venueType, setVenueType] = useState("Auditorium");
  const [venueLocation, setVenueLocation] = useState("");
  const [venueDescription, setVenueDescription] = useState("");
  const [venueStatus, setVenueStatus] = useState<VenueStatus>("ACTIVE");

  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!venueId) return;
    getVenueByIdAction(venueId).then((res) => {
      setLoading(false);
      if (res.success && "venue" in res && res.venue) {
        setVenueCode(res.venue.venue_code);
        setVenueName(res.venue.venue_name);
        setVenueType(res.venue.venue_type);
        setVenueLocation(res.venue.venue_location || "");
        setVenueDescription(res.venue.venue_description || "");
        setVenueStatus(res.venue.venue_status);
      } else {
        setFormError(res.error || "Venue not found.");
      }
    });
  }, [venueId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!venueName.trim()) {
      setFormError("Venue Name is required.");
      return;
    }

    startTransition(async () => {
      const input: UpdateVenueInput = {
        venue_name: venueName.trim(),
        venue_type: venueType,
        venue_location: venueLocation.trim() || null,
        venue_description: venueDescription.trim() || null,
        venue_status: venueStatus,
      };

      const result = await updateVenueAction(venueId, input);
      if (result.success) {
        router.push("/competitions/venues");
      } else {
        setFormError(result.error || "Failed to update custom venue.");
      }
    });
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center text-xs text-ink-secondary">
        Loading venue details...
      </div>
    );
  }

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
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-soft-green/60 text-[#426C5B] border border-[#829B91]/30">
              {venueCode}
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-ink-primary flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#426C5B]" />
            Edit Custom Venue: {venueName}
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Modify venue specifications, status, and physical location notes.
          </p>
        </div>

        <Link href="/competitions/venues">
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
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-ink-secondary">
            Permanent Venue ID (Immutable)
          </label>
          <Input
            value={venueCode}
            disabled
            className="text-xs h-10 bg-[#F5F7F6] font-mono text-ink-secondary border-border"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="venueName" className="block text-xs font-semibold text-ink-primary">
            Venue Name <span className="text-red-500">*</span>
          </label>
          <Input
            id="venueName"
            type="text"
            required
            value={venueName}
            onChange={(e) => setVenueName(e.target.value)}
            className="text-xs h-10 border-border"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label htmlFor="venueType" className="block text-xs font-semibold text-ink-primary">
              Venue Classification <span className="text-red-500">*</span>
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

          <div className="space-y-2">
            <label htmlFor="venueStatus" className="block text-xs font-semibold text-ink-primary">
              Operational Status <span className="text-red-500">*</span>
            </label>
            <select
              id="venueStatus"
              value={venueStatus}
              onChange={(e) => setVenueStatus(e.target.value as VenueStatus)}
              className="w-full h-10 text-xs rounded-md border border-border bg-white px-3 text-ink-primary focus:outline-none focus:ring-1 focus:ring-[#829B91]"
            >
              <option value="ACTIVE">Active (Available for Assignment)</option>
              <option value="INACTIVE">Inactive (Under Maintenance / Closed)</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="venueLocation" className="block text-xs font-semibold text-ink-primary">
            Location / Floor / Wing
          </label>
          <Input
            id="venueLocation"
            type="text"
            value={venueLocation}
            onChange={(e) => setVenueLocation(e.target.value)}
            className="text-xs h-10 border-border"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="venueDescription" className="block text-xs font-semibold text-ink-primary">
            Description, Capacity & Amenities
          </label>
          <textarea
            id="venueDescription"
            rows={3}
            value={venueDescription}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setVenueDescription(e.target.value)}
            className="w-full rounded-md border border-border p-2.5 text-xs text-ink-primary focus:outline-none focus:ring-1 focus:ring-[#829B91]"
          />
        </div>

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
            {isPending ? "Saving Changes..." : "Save Venue Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
