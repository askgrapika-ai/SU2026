import React from "react";
import { getVenueLiveStatuses } from "@/lib/live/store";
import { VenueLiveStatusView } from "@/components/live/venue-live-status-view";

export const metadata = {
  title: "Venue-Wise Live Status | Bharatiya Samskruti Utsav 2026",
  description:
    "Live stage occupancy, active sessions, and upcoming contests across all custom festival venues.",
};

export default async function VenueLiveStatusPage() {
  const venues = getVenueLiveStatuses(1);

  return (
    <div className="container mx-auto py-6 px-4 max-w-7xl">
      <VenueLiveStatusView initialVenues={venues} />
    </div>
  );
}
