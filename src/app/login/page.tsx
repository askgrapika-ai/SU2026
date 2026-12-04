"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LoadingState } from "@/components/shared/loading-state";
import { EVENT_INFO } from "@/lib/constants";
import { loginAction, switchDevRoleAction, requestPasswordResetAction } from "@/lib/auth/actions";
import { RoleName } from "@/types/auth";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Forgot password dialog
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [forgotLoading, setForgotLoading] = useState(false);

  // Quick Role Password Dialog
  const [quickRoleModalOpen, setQuickRoleModalOpen] = useState(false);
  const [selectedQuickRole, setSelectedQuickRole] = useState<{ role: RoleName; label: string; email: string } | null>(null);
  const [quickRolePassword, setQuickRolePassword] = useState("");
  const [showQuickRolePassword, setShowQuickRolePassword] = useState(false);
  const [quickRoleError, setQuickRoleError] = useState<string | null>(null);
  const [quickRoleLoading, setQuickRoleLoading] = useState(false);

  // Check URL query parameters for middleware error codes
  useEffect(() => {
    const error = searchParams.get("error");
    if (error === "account_inactive") {
      setErrorMessage("Your account is currently inactive. Please contact the Super Administrator.");
    } else if (error === "account_suspended") {
      setErrorMessage("Your account access has been suspended. Please contact the Trust committee.");
    } else if (error === "unauthenticated") {
      setErrorMessage("Please sign in to access the management console.");
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const res = await loginAction(email, password);
      if (!res.success) {
        setErrorMessage(res.error || "Authentication failed.");
      } else {
        router.push("/dashboard");
      }
    } catch {
      setErrorMessage("An unexpected network error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenQuickRole = (role: RoleName, label: string, email: string) => {
    setSelectedQuickRole({ role, label, email });
    setQuickRolePassword("");
    setQuickRoleError(null);
    setShowQuickRolePassword(false);
    setQuickRoleModalOpen(true);
  };

  const handleConfirmQuickRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuickRole) return;
    setQuickRoleLoading(true);
    setQuickRoleError(null);
    try {
      const res = await switchDevRoleAction(selectedQuickRole.role, quickRolePassword);
      if (res.success) {
        setQuickRoleModalOpen(false);
        router.push("/dashboard");
      } else {
        setQuickRoleError(res.error || "Access Denied: Incorrect password.");
      }
    } catch {
      setQuickRoleError("Could not authenticate role. Please verify your password.");
    } finally {
      setQuickRoleLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    try {
      const res = await requestPasswordResetAction(forgotEmail);
      setForgotSuccess(res.message);
    } catch {
      setForgotSuccess("If this email belongs to an active account, password instructions have been sent.");
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-soft-green text-[#426C5B] font-bold text-2xl shadow-xs">
            ❀
          </div>
          <div className="space-y-0.5">
            <span className="text-[11px] font-bold uppercase tracking-widest text-primary block">
              {EVENT_INFO.organization}
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-ink-primary">
              {EVENT_INFO.nameEnglish}
            </h1>
            <p className="text-xs text-ink-secondary">
              Cultural & Traditional Competitions Management System
            </p>
          </div>
        </div>

        {/* Login Card */}
        <Card className="border-border shadow-card bg-white">
          <CardHeader className="space-y-1 pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold text-ink-primary">
                Organization Sign In
              </CardTitle>
              <Badge variant="secondary" className="text-[10px] font-medium">
                Phase 2 Secure Auth
              </Badge>
            </div>
            <CardDescription className="text-xs text-ink-secondary">
              Enter your authorized organization email address and password to proceed.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Error Message Alert */}
            {errorMessage && (
              <div className="flex items-start gap-2.5 rounded-xl bg-status-error-bg border border-red-200 p-3 text-xs text-status-error">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Address */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-3 h-4 w-4 text-ink-muted pointer-events-none" />
                  <Input
                    type="email"
                    placeholder="admin@akonditrust.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9 text-xs"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-ink-secondary">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(email);
                      setForgotSuccess(null);
                      setForgotOpen(true);
                    }}
                    className="text-[11px] text-primary hover:underline font-medium"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <Lock className="absolute left-3 h-4 w-4 text-ink-muted pointer-events-none" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 pr-9 text-xs"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 p-0.5 text-ink-muted hover:text-ink-primary"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="rememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary h-3.5 w-3.5"
                />
                <label
                  htmlFor="rememberMe"
                  className="text-xs text-ink-secondary cursor-pointer"
                >
                  Keep me signed in for 7 days
                </label>
              </div>

              {/* Sign In Button */}
              <Button
                type="submit"
                disabled={loading}
                className="w-full font-semibold text-xs h-10"
              >
                {loading ? "Authenticating session..." : "Sign In to Workspace"}
              </Button>
            </form>

              {/* Quick Access Roles (Password Protected) */}
              <div className="pt-3 border-t border-border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    Quick Role Access (Password Protected)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {[
                    { label: "👑 Chanakya (Super Admin)", role: "super_admin" as RoleName, email: "chanakya@akonditrust.com" },
                    { label: "🎙️ Harsha / Chanakya (Live & LED)", role: "live_manager" as RoleName, email: "harsha@akonditrust.com" },
                    { label: "📋 Lavanya & Teju (Pre-Reg / Arrival)", role: "organization_member" as RoleName, email: "lavanya@akonditrust.com" },
                    { label: "⚡ Sriram & Vani (Spot Registration)", role: "registration_team" as RoleName, email: "sriram@akonditrust.com" },
                    { label: "🖨️ Shiva (Printing Desk)", role: "printing_desk" as RoleName, email: "shiva@akonditrust.com" },
                    { label: "🏆 Admin (Winners & WhatsApp)", role: "admin" as RoleName, email: "admin@akonditrust.com" },
                  ].map((item) => (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => handleOpenQuickRole(item.role, item.label, item.email)}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-border bg-[#FAFBFA] hover:bg-soft-green text-[11px] text-ink-secondary hover:text-[#315B49] transition-colors text-left"
                    >
                      <span className="font-semibold">{item.label}</span>
                      <ArrowRight className="h-2.5 w-2.5 opacity-50" />
                    </button>
                  ))}
                </div>
              </div>

            {/* Security Warning Notice */}
            <div className="rounded-xl bg-[#F7F8F6] border border-border p-3 text-[11px] text-ink-secondary flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#426C5B] mt-0.5" />
              <span>
                <strong>Authorized Staff Only:</strong> Public self-registration is permanently disabled. Only Trust administrators can issue account invitations.
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Public Live Screen Link */}
        <div className="text-center">
          <Link
            href="/display/main"
            className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
          >
            <span>View Public Live LED Display Board</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Forgot Password Dialog */}
      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Your Password</DialogTitle>
            <DialogDescription>
              Enter your registered organization email address. We will verify and dispatch a secure password recovery link.
            </DialogDescription>
          </DialogHeader>

          {forgotSuccess ? (
            <div className="space-y-4 py-2">
              <div className="flex items-start gap-2.5 rounded-xl bg-soft-green p-3 text-xs text-[#315B49]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#426C5B] mt-0.5" />
                <span className="leading-relaxed">{forgotSuccess}</span>
              </div>
              <DialogFooter>
                <Button
                  size="sm"
                  onClick={() => setForgotOpen(false)}
                  className="w-full"
                >
                  Return to Sign In
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4 py-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Organization Email Address
                </label>
                <Input
                  type="email"
                  placeholder="admin@akonditrust.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="text-xs"
                  required
                />
              </div>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setForgotOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={forgotLoading}>
                  {forgotLoading ? "Sending..." : "Send Reset Instructions"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Quick Role Password Verification Dialog */}
      <Dialog open={quickRoleModalOpen} onOpenChange={setQuickRoleModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 mb-2">
              <Lock className="h-6 w-6" />
            </div>
            <DialogTitle className="text-base font-bold">
              Sign In as {selectedQuickRole?.label}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Please enter the authorized festival password to access this role profile.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmQuickRole} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Authorized Password:
              </label>
              <div className="relative">
                <Input
                  type={showQuickRolePassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={quickRolePassword}
                  onChange={(e) => {
                    setQuickRolePassword(e.target.value);
                    setQuickRoleError(null);
                  }}
                  className="h-10 text-sm font-mono pr-10"
                  autoFocus
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowQuickRolePassword(!showQuickRolePassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  tabIndex={-1}
                >
                  {showQuickRolePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {quickRoleError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                <span>{quickRoleError}</span>
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setQuickRoleModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={quickRoleLoading || !quickRolePassword}
                className="bg-[#426C5B] hover:bg-[#325245] text-white font-bold"
              >
                {quickRoleLoading ? "Authenticating..." : "Authorize & Sign In"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading authentication portal..." />}>
      <LoginForm />
    </Suspense>
  );
}
