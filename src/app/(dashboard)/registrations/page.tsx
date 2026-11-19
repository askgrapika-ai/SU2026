import React, { Suspense } from "react";
import { RegistrationDirectory } from "@/components/registrations/registration-directory";
import { RefreshCw } from "lucide-react";

export default function RegistrationsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-slate-400">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-[#829B91]" />
          Loading registrations...
        </div>
      }
    >
      <RegistrationDirectory />
    </Suspense>
  );
}
