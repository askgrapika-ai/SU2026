"use client";

import React, { useState, useEffect, useRef } from "react";
import { Lock, Shield, Eye, EyeOff, AlertTriangle, ArrowRight, LogOut, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserProfile } from "@/types/auth";

interface WorkstationLockProps {
  currentUser?: UserProfile | null;
}

export function WorkstationLock({ currentUser: propUser }: WorkstationLockProps) {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(propUser || null);
  const [isLocked, setIsLocked] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!currentUser) {
      fetch("/api/auth/me")
        .then((res) => res.json())
        .then((data) => {
          if (data?.user) setCurrentUser(data.user);
        })
        .catch(() => {});
    }
  }, [currentUser]);

  useEffect(() => {
    // Check initial locked state from storage
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("bsu_workstation_locked");
      if (stored === "true") {
        setIsLocked(true);
      }
    }

    // Listen for custom lock event
    const handleLockEvent = () => {
      localStorage.setItem("bsu_workstation_locked", "true");
      setIsLocked(true);
      setPassword("");
      setError(null);
    };

    // Keyboard shortcut: Alt+L or Ctrl+Shift+L
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.altKey && e.key.toLowerCase() === "l") ||
        (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "l")
      ) {
        e.preventDefault();
        handleLockEvent();
      }
    };

    window.addEventListener("bsu_lock_workstation", handleLockEvent);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("bsu_lock_workstation", handleLockEvent);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (isLocked) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isLocked]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // Festival master password check
    if (password.trim() === "SU2026") {
      localStorage.removeItem("bsu_workstation_locked");
      setIsLocked(false);
      setPassword("");
      setError(null);
      setLoading(false);
    } else {
      setError("Access Denied: Incorrect authorized password.");
      setLoading(false);
      setPassword("");
      inputRef.current?.focus();
    }
  };

  const handleSignOut = async () => {
    localStorage.removeItem("bsu_workstation_locked");
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    window.location.href = "/login";
  };

  if (!isLocked) return null;

  const displayName = currentUser?.full_name || "Operator Session";
  const displayRole = currentUser?.role_display_name || "Festival Staff";

  return (
    <div
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-2xl p-4 select-none animate-in fade-in duration-200"
      aria-modal="true"
      role="dialog"
    >
      <div className="w-full max-w-md space-y-6">
        {/* Lock Header Card */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 shadow-2xl p-6 sm:p-8 space-y-6 text-center">
          {/* Lock Icon */}
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 shadow-lg shadow-amber-500/10 animate-pulse">
            <Lock className="h-8 w-8" />
          </div>

          {/* Title & Description */}
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Workstation Locked
            </h2>
            <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
              This console is locked to protect student records and event operations while away from the laptop.
            </p>
          </div>

          {/* Active Operator Pill */}
          <div className="flex items-center justify-center gap-3 rounded-2xl bg-slate-800/80 border border-slate-700/60 p-3 text-left">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#426C5B] text-white font-black text-sm">
              {displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-white truncate">{displayName}</div>
              <div className="text-[11px] font-medium text-emerald-400 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 inline-block"></span>
                <span>{displayRole}</span>
              </div>
            </div>
          </div>

          {/* Unlock Form */}
          <form onSubmit={handleUnlock} className="space-y-4 pt-1">
            <div className="space-y-1.5 text-left">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Enter Password to Resume:
              </label>
              <div className="relative">
                <Input
                  ref={inputRef}
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter authorized password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                  className="bg-slate-950/80 border-slate-700 text-white placeholder:text-slate-500 pr-10 h-11 text-sm rounded-xl focus:ring-emerald-500 focus:border-emerald-500"
                  autoFocus
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs text-left animate-in fade-in duration-150">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              disabled={loading || !password}
              className="w-full h-11 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-900/30 text-sm transition-all"
            >
              <Lock className="h-4 w-4 mr-2" />
              <span>Unlock Workstation</span>
            </Button>
          </form>

          {/* Footer note & Sign Out */}
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span className="text-[10px]">Tip: Press Alt+L to lock anytime</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Festival Branding */}
        <div className="text-center text-[11px] text-slate-500">
          Bharatiya Samskruti Utsav 2026 &bull; Secure Workstation Environment
        </div>
      </div>
    </div>
  );
}
