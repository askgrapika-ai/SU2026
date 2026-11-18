import React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type SystemStatusType =
  | "live"
  | "upcoming"
  | "closing-soon"
  | "closed"
  | "present"
  | "absent"
  | "not-marked"
  | "registered"
  | "cancelled"
  | "paused"
  | "completed";

interface StatusBadgeProps {
  status: string;
  className?: string;
  pulse?: boolean;
}

export function StatusBadge({ status, className, pulse = false }: StatusBadgeProps) {
  const normalized = status.toLowerCase().replace(/[\s_]+/g, "-");

  let variant: "default" | "secondary" | "destructive" | "warning" | "info" | "outline" | "muted" = "muted";
  let dotColor = "bg-ink-secondary";

  if (["live", "present", "registered", "open", "active"].includes(normalized)) {
    variant = "secondary";
    dotColor = "bg-[#426C5B]";
  } else if (["closing-soon", "upcoming", "starting-soon", "5-min-left", "warning"].includes(normalized)) {
    variant = "warning";
    dotColor = "bg-status-warning";
  } else if (["closed", "absent", "cancelled", "disqualified", "error"].includes(normalized)) {
    variant = "destructive";
    dotColor = "bg-status-error";
  } else if (["completed", "info", "scheduled"].includes(normalized)) {
    variant = "info";
    dotColor = "bg-status-info";
  }

  const isLive = normalized === "live";

  return (
    <Badge
      variant={variant}
      className={cn("gap-1.5 font-medium uppercase tracking-wider text-[10px]", className)}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          dotColor,
          (pulse || isLive) && "animate-pulse"
        )}
      />
      {status}
    </Badge>
  );
}
