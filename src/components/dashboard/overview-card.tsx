import React from "react";
import { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface OverviewCardProps {
  title: string;
  value: string | number;
  note: string;
  icon: LucideIcon;
  badge?: string;
  isPlaceholder?: boolean;
}

export function OverviewCard({
  title,
  value,
  note,
  icon: Icon,
  badge,
  isPlaceholder = true,
}: OverviewCardProps) {
  return (
    <Card className="p-4 sm:p-5 hover:border-primary/40 transition-all duration-200">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-ink-secondary">{title}</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-ink-primary">
              {value}
            </span>
            {isPlaceholder && (
              <span className="text-[10px] text-ink-muted bg-muted px-1.5 py-0.5 rounded-sm">
                Unseeded
              </span>
            )}
          </div>
          <p className="text-[11px] text-ink-muted">{note}</p>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft-green text-[#426C5B]">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {badge && (
        <div className="mt-3 pt-2 border-t border-border/60">
          <span className="text-[10px] text-[#426C5B] font-medium">{badge}</span>
        </div>
      )}
    </Card>
  );
}
