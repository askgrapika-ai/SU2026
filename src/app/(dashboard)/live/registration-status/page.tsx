import React from "react";
import { RegistrationControlDashboard } from "@/components/cutoffs/registration-control-dashboard";

export const metadata = {
  title: "Live Registration Status & Cutoffs | Bharatiya Samskruti Utsav 2026",
  description: "Live T-10m closing automation, server-synchronized countdowns, and administrative overrides.",
};

export default function LiveRegistrationStatusPage() {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <RegistrationControlDashboard />
    </div>
  );
}
