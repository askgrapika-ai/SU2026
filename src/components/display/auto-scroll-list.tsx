"use client";

import React, { useEffect, useRef, useState } from "react";

interface AutoScrollListProps {
  children: React.ReactNode;
  className?: string;
  maxHeight?: string; // e.g. "560px"
  speed?: number; // pixels per frame (default 0.75)
  pauseAtEndsMs?: number; // ms to pause at top/bottom (default 3500)
  resetTrigger?: any; // e.g. selectedDay or items count
}

export function AutoScrollList({
  children,
  className = "",
  maxHeight = "560px",
  speed = 0.75,
  pauseAtEndsMs = 3500,
  resetTrigger,
}: AutoScrollListProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hasOverflow, setHasOverflow] = useState(false);
  const isHovered = useRef(false);
  const isPaused = useRef(true); // Start paused at top for pauseAtEndsMs
  const direction = useRef<"DOWN" | "UP">("DOWN");
  const pauseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Check if content overflows and needs auto-scrolling
  const checkOverflow = () => {
    const el = containerRef.current;
    if (!el) return false;
    const overflows = el.scrollHeight > el.clientHeight + 15;
    setHasOverflow(overflows);
    return overflows;
  };

  // Reset to top when resetTrigger changes (e.g. Day 1 -> Day 2)
  useEffect(() => {
    const el = containerRef.current;
    if (el) {
      el.scrollTop = 0;
    }
    direction.current = "DOWN";
    isPaused.current = true;
    if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);

    // Initial pause at top so viewers can read the first cards
    pauseTimerRef.current = setTimeout(() => {
      isPaused.current = false;
    }, pauseAtEndsMs);

    setTimeout(checkOverflow, 200);
  }, [resetTrigger, pauseAtEndsMs]);

  // Main animation frame loop
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    checkOverflow();

    const loop = () => {
      const container = containerRef.current;
      if (container) {
        const canScroll = container.scrollHeight > container.clientHeight + 15;
        if (canScroll) {
          if (!isHovered.current && !isPaused.current) {
            if (direction.current === "DOWN") {
              container.scrollTop += speed;
              const atBottom =
                container.scrollTop + container.clientHeight >=
                container.scrollHeight - 4;

              if (atBottom) {
                isPaused.current = true;
                if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
                pauseTimerRef.current = setTimeout(() => {
                  direction.current = "UP";
                  isPaused.current = false;
                }, pauseAtEndsMs);
              }
            } else {
              // Smooth gliding scroll back to the top
              container.scrollTop -= speed * 1.8;
              const atTop = container.scrollTop <= 2;

              if (atTop) {
                container.scrollTop = 0;
                isPaused.current = true;
                if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
                pauseTimerRef.current = setTimeout(() => {
                  direction.current = "DOWN";
                  isPaused.current = false;
                }, pauseAtEndsMs);
              }
            }
          }
        }
      }

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
    };
  }, [speed, pauseAtEndsMs]);

  return (
    <div className="flex-1 flex flex-col min-h-0 relative">
      <div
        ref={containerRef}
        onMouseEnter={() => {
          isHovered.current = true;
        }}
        onMouseLeave={() => {
          isHovered.current = false;
        }}
        onTouchStart={() => {
          isHovered.current = true;
        }}
        onTouchEnd={() => {
          setTimeout(() => {
            isHovered.current = false;
          }, 2500);
        }}
        style={{ maxHeight }}
        className={`flex-1 overflow-y-auto pr-1 scroll-smooth ${className}`}
      >
        {children}
      </div>

      {/* Subtle Auto-Scroll Active Indicator for LED display monitoring */}
      {hasOverflow && (
        <div className="flex items-center justify-between pt-2 px-1 text-[10px] font-semibold text-slate-400 select-none border-t border-slate-100 mt-2">
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Auto-scrolling panel</span>
          </span>
          <span className="text-[9px] uppercase tracking-wider text-slate-400">
            Hover or touch to pause
          </span>
        </div>
      )}
    </div>
  );
}
