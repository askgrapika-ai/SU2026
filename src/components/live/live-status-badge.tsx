"use client";

import React from "react";
import { CompetitionExecutionStatus } from "@/types/live";
import { Badge } from "@/components/ui/badge";
import {
  Radio,
  PauseCircle,
  CheckCircle2,
  AlertOctagon,
  Clock,
  Calendar,
  Lock,
  DoorOpen,
  Sparkles,
} from "lucide-react";

interface LiveStatusBadgeProps {
  status: CompetitionExecutionStatus | "IDLE";
  className?: string;
  showIcon?: boolean;
}

export function LiveStatusBadge({ status, className = "", showIcon = true }: LiveStatusBadgeProps) {
  switch (status) {
    case "LIVE":
      return (
        <Badge
          className={`bg-rose-600 text-white hover:bg-rose-700 font-semibold px-2.5 py-0.5 shadow-sm inline-flex items-center gap-1.5 animate-pulse ${className}`}
        >
          {showIcon && <span className="h-2 w-2 rounded-full bg-white inline-block animate-ping" />}
          {showIcon && <Radio className="h-3.5 w-3.5" />}
          LIVE NOW
        </Badge>
      );

    case "PAUSED":
      return (
        <Badge
          variant="outline"
          className={`bg-amber-100 text-amber-900 border-amber-300 font-medium px-2.5 py-0.5 inline-flex items-center gap-1 ${className}`}
        >
          {showIcon && <PauseCircle className="h-3.5 w-3.5 text-amber-600" />}
          PAUSED
        </Badge>
      );

    case "STARTING_SOON":
      return (
        <Badge
          className={`bg-indigo-600 text-white hover:bg-indigo-700 font-medium px-2.5 py-0.5 inline-flex items-center gap-1 ${className}`}
        >
          {showIcon && <Sparkles className="h-3.5 w-3.5 text-indigo-200" />}
          STARTING SOON
        </Badge>
      );

    case "REGISTRATION_OPEN":
      return (
        <Badge
          variant="outline"
          className={`bg-emerald-50 text-emerald-800 border-emerald-300 font-medium px-2.5 py-0.5 inline-flex items-center gap-1 ${className}`}
        >
          {showIcon && <DoorOpen className="h-3.5 w-3.5 text-emerald-600" />}
          REG. OPEN
        </Badge>
      );

    case "CLOSING_SOON":
      return (
        <Badge
          variant="outline"
          className={`bg-amber-50 text-amber-800 border-amber-400 font-medium px-2.5 py-0.5 inline-flex items-center gap-1 ${className}`}
        >
          {showIcon && <Clock className="h-3.5 w-3.5 text-amber-600" />}
          CLOSING SOON
        </Badge>
      );

    case "REGISTRATION_CLOSED":
      return (
        <Badge
          variant="outline"
          className={`bg-slate-100 text-slate-800 border-slate-300 font-medium px-2.5 py-0.5 inline-flex items-center gap-1 ${className}`}
        >
          {showIcon && <Lock className="h-3.5 w-3.5 text-slate-600" />}
          REG. CLOSED
        </Badge>
      );

    case "SCHEDULED":
      return (
        <Badge
          variant="outline"
          className={`bg-blue-50 text-blue-800 border-blue-200 font-medium px-2.5 py-0.5 inline-flex items-center gap-1 ${className}`}
        >
          {showIcon && <Calendar className="h-3.5 w-3.5 text-blue-600" />}
          SCHEDULED
        </Badge>
      );

    case "COMPLETED":
      return (
        <Badge
          variant="outline"
          className={`bg-teal-50 text-teal-800 border-teal-300 font-medium px-2.5 py-0.5 inline-flex items-center gap-1 ${className}`}
        >
          {showIcon && <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />}
          COMPLETED
        </Badge>
      );

    case "CANCELLED":
      return (
        <Badge
          variant="destructive"
          className={`bg-red-100 text-red-900 border-red-300 font-medium px-2.5 py-0.5 inline-flex items-center gap-1 ${className}`}
        >
          {showIcon && <AlertOctagon className="h-3.5 w-3.5 text-red-600" />}
          CANCELLED
        </Badge>
      );

    case "NOT_SCHEDULED":
      return (
        <Badge
          variant="outline"
          className={`bg-gray-100 text-gray-600 border-gray-300 font-medium px-2.5 py-0.5 inline-flex items-center gap-1 ${className}`}
        >
          {showIcon && <Clock className="h-3.5 w-3.5 text-gray-500" />}
          NOT SCHEDULED
        </Badge>
      );

    case "IDLE":
    default:
      return (
        <Badge
          variant="outline"
          className={`bg-gray-50 text-gray-600 border-gray-200 font-normal px-2 py-0.5 ${className}`}
        >
          IDLE
        </Badge>
      );
  }
}
