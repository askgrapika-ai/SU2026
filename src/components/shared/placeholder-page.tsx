import React from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LucideIcon, Clock, Layers } from "lucide-react";

interface PlaceholderPageProps {
  title: string;
  description: string;
  phaseNumber: number;
  phaseName: string;
  icon: LucideIcon;
  subfeatures?: string[];
}

export function PlaceholderPage({
  title,
  description,
  phaseNumber,
  phaseName,
  icon: Icon,
  subfeatures = [],
}: PlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: title },
        ]}
      />

      <Card className="border-dashed border-border bg-white">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 rounded-xl bg-soft-green/50 border border-[#D5E3DA] mb-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-soft-green text-[#426C5B]">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#426C5B]">
                    SCHEDULED IMPLEMENTATION
                  </span>
                  <Badge variant="secondary" className="text-[10px]">
                    Phase {phaseNumber}
                  </Badge>
                </div>
                <p className="text-xs text-ink-secondary mt-0.5">
                  This module will be fully developed in <strong>{phaseName}</strong> in accordance with the project roadmap.
                </p>
              </div>
            </div>
            <div className="text-xs text-ink-muted">
              Current: <strong>Phase 1 (Foundation Active)</strong>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subfeatures.map((feature, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 p-3.5 rounded-lg border border-border bg-[#FAFBFA]"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white border border-border text-ink-secondary">
                  <Layers className="h-3.5 w-3.5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-ink-primary">
                    {feature}
                  </div>
                  <div className="text-[11px] text-ink-muted mt-0.5">
                    Schema & types defined in Phase 1
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
