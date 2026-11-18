import React from "react";
import { cn } from "@/lib/utils";

interface DashboardSectionProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function DashboardSection({
  title,
  description,
  actions,
  children,
  className,
}: DashboardSectionProps) {
  return (
    <section className={cn("space-y-3", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 pb-1">
        <div>
          <h2 className="text-sm font-semibold text-ink-primary tracking-tight">
            {title}
          </h2>
          {description && (
            <p className="text-xs text-ink-secondary">{description}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2 pt-1 sm:pt-0">{actions}</div>}
      </div>
      {children}
    </section>
  );
}
