import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  label?: string;
  className?: string;
  fullscreen?: boolean;
}

export function LoadingState({
  label = "Loading information...",
  className,
  fullscreen = false,
}: LoadingStateProps) {
  const content = (
    <div className={cn("flex flex-col items-center justify-center p-8 gap-3", className)}>
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <p className="text-xs text-ink-secondary">{label}</p>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/70 backdrop-blur-xs">
        {content}
      </div>
    );
  }

  return content;
}
