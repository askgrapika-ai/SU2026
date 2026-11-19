"use client";

import React, { useEffect, useState } from "react";
import { RegistrationCutoffStatus, OverrideType } from "@/types/cutoff";
import { Clock, AlertTriangle, CheckCircle2, XCircle, RefreshCw } from "lucide-react";

interface CountdownTimerProps {
  effectiveCutoffAt: string | null;
  scheduledStartTime: string | null;
  initialStatus: RegistrationCutoffStatus;
  overrideType: OverrideType;
  isAcceptingRegistrations: boolean;
  allowUnscheduled: boolean;
  serverTimeOffsetMs?: number; // clientNow - serverNow
  compact?: boolean;
  onStatusChange?: (newStatus: RegistrationCutoffStatus) => void;
}

export function CountdownTimer({
  effectiveCutoffAt,
  scheduledStartTime,
  initialStatus,
  overrideType,
  isAcceptingRegistrations,
  allowUnscheduled,
  serverTimeOffsetMs = 0,
  compact = false,
  onStatusChange,
}: CountdownTimerProps) {
  const [timeLeftMs, setTimeLeftMs] = useState<number>(() => {
    if (!effectiveCutoffAt) return 0;
    const target = new Date(effectiveCutoffAt).getTime();
    const now = Date.now() - serverTimeOffsetMs;
    return Math.max(0, target - now);
  });

  const [currentStatus, setCurrentStatus] = useState<RegistrationCutoffStatus>(initialStatus);

  useEffect(() => {
    if (!effectiveCutoffAt) {
      if (allowUnscheduled) {
        setCurrentStatus("OPEN");
      } else {
        setCurrentStatus("CLOSED");
      }
      return;
    }

    const interval = setInterval(() => {
      const target = new Date(effectiveCutoffAt).getTime();
      const now = Date.now() - serverTimeOffsetMs;
      const diff = target - now;

      if (overrideType === "MANUALLY_CLOSED") {
        setTimeLeftMs(0);
        setCurrentStatus("MANUALLY_CLOSED");
        return;
      }

      if (diff <= 0) {
        setTimeLeftMs(0);
        setCurrentStatus("CLOSED");
        if (onStatusChange && currentStatus !== "CLOSED") {
          onStatusChange("CLOSED");
        }
      } else {
        setTimeLeftMs(diff);

        let newStatus: RegistrationCutoffStatus = "OPEN";
        if (overrideType === "EXTENDED") {
          newStatus = "EXTENDED";
        } else if (overrideType === "REOPENED") {
          newStatus = "REOPENED";
        } else {
          const tenMins = 10 * 60 * 1000;
          const fiveMins = 5 * 60 * 1000;
          if (diff <= fiveMins) {
            newStatus = "FIVE_MINUTES_LEFT";
          } else if (diff <= tenMins) {
            newStatus = "CLOSING_SOON";
          } else {
            newStatus = "OPEN";
          }
        }

        if (newStatus !== currentStatus) {
          setCurrentStatus(newStatus);
          if (onStatusChange) onStatusChange(newStatus);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [effectiveCutoffAt, overrideType, allowUnscheduled, serverTimeOffsetMs, currentStatus, onStatusChange]);

  // Format time components
  const totalSecs = Math.max(0, Math.floor(timeLeftMs / 1000));
  const hours = Math.floor(totalSecs / 3600);
  const minutes = Math.floor((totalSecs % 3600) / 60);
  const seconds = totalSecs % 60;

  const formattedTime = [
    hours.toString().padStart(2, "0"),
    minutes.toString().padStart(2, "0"),
    seconds.toString().padStart(2, "0"),
  ].join(":");

  // Badge configuration based on status
  const badgeConfig: Record<
    RegistrationCutoffStatus,
    { label: string; bg: string; text: string; border: string; icon: React.ComponentType<{ className?: string }> }
  > = {
    OPEN: {
      label: "OPEN",
      bg: "bg-[#E8F0EB]",
      text: "text-[#2D5A43]",
      border: "border-[#829B91]/30",
      icon: CheckCircle2,
    },
    CLOSING_SOON: {
      label: "CLOSING SOON (10m)",
      bg: "bg-[#F4F0E8]",
      text: "text-[#8C6D23]",
      border: "border-[#D4C3A3]",
      icon: Clock,
    },
    FIVE_MINUTES_LEFT: {
      label: "5 MINUTES LEFT",
      bg: "bg-[#F7ECE7]",
      text: "text-[#A64B2A]",
      border: "border-[#E8C2B5]",
      icon: AlertTriangle,
    },
    CLOSED: {
      label: "CLOSED",
      bg: "bg-rose-50",
      text: "text-rose-700",
      border: "border-rose-200",
      icon: XCircle,
    },
    EXTENDED: {
      label: "EXTENDED",
      bg: "bg-[#EAF0F6]",
      text: "text-[#2C5282]",
      border: "border-[#BEE3F8]",
      icon: Clock,
    },
    REOPENED: {
      label: "REOPENED",
      bg: "bg-[#E8F0EB]",
      text: "text-[#2D5A43]",
      border: "border-[#829B91]/40",
      icon: RefreshCw,
    },
    MANUALLY_CLOSED: {
      label: "MANUALLY CLOSED",
      bg: "bg-rose-50",
      text: "text-rose-700",
      border: "border-rose-200",
      icon: XCircle,
    },
  };

  const currentBadge = badgeConfig[currentStatus] || badgeConfig.CLOSED;
  const BadgeIcon = currentBadge.icon;

  if (!effectiveCutoffAt) {
    if (allowUnscheduled) {
      return (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#E8F0EB] text-[#2D5A43] border border-[#829B91]/30">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>NO CUTOFF (Unscheduled)</span>
        </div>
      );
    }
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200">
        <Clock className="w-3.5 h-3.5 text-slate-400" />
        <span>SCHEDULE NOT AVAILABLE</span>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${currentBadge.bg} ${currentBadge.text} ${currentBadge.border}`}
        >
          <BadgeIcon className="w-3 h-3" />
          {currentBadge.label}
        </span>
        {currentStatus !== "CLOSED" && currentStatus !== "MANUALLY_CLOSED" && (
          <span className="font-mono text-xs font-bold text-slate-700 tracking-wider">
            {formattedTime}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${currentBadge.bg} ${currentBadge.text} ${currentBadge.border}`}
        >
          <BadgeIcon className="w-3.5 h-3.5" />
          {currentBadge.label}
        </span>
      </div>
      {currentStatus !== "CLOSED" && currentStatus !== "MANUALLY_CLOSED" ? (
        <div className="flex items-baseline gap-1">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wide">Closes in:</span>
          <span className="font-mono text-sm font-bold text-slate-800 tracking-wider">
            {formattedTime}
          </span>
        </div>
      ) : (
        <span className="text-xs text-rose-600 font-medium">Cutoff reached</span>
      )}
    </div>
  );
}
